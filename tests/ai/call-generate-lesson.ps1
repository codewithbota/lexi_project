# LEX-28: end-to-end test of the deployed generate-lesson function (Windows PowerShell).
# What it does: logs in a test user, gives AI consent, creates a lesson with 10 highlights,
# calls the function once (one batch of 10), prints the notes and the time, then deletes the lesson.
# Run from the repository root:  powershell -ExecutionPolicy Bypass -File tests\ai\call-generate-lesson.ps1
# The password is typed by you and is not saved anywhere.

$ErrorActionPreference = 'Stop'

# 1. Supabase URL and public key from src/mobile/.env
$envFile = Join-Path $PSScriptRoot '..\..\src\mobile\.env'
if (-not (Test-Path $envFile)) { throw "File not found: $envFile. Create it from .env.example first." }
$vars = @{}
Get-Content $envFile | Where-Object { $_ -match '^\s*([A-Z_]+)\s*=\s*(.+)\s*$' } | ForEach-Object { $vars[$Matches[1]] = $Matches[2] }
$url = $vars['EXPO_PUBLIC_SUPABASE_URL']
$anonKey = $vars['EXPO_PUBLIC_SUPABASE_ANON_KEY']
if (-not $url -or -not $anonKey) { throw 'Fill EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY in src/mobile/.env' }

function Invoke-Json($method, $path, $body, $token, $extraHeaders = @{}) {
    $headers = @{ apikey = $anonKey } + $extraHeaders
    if ($token) { $headers.Authorization = "Bearer $token" }
    $params = @{ Method = $method; Uri = "$url$path"; Headers = $headers; ContentType = 'application/json; charset=utf-8' }
    if ($null -ne $body) { $params.Body = [System.Text.Encoding]::UTF8.GetBytes(($body | ConvertTo-Json -Depth 10)) }
    Invoke-RestMethod @params
}

# 2. Log in the test user
$email = Read-Host 'Test user email'
$secure = Read-Host 'Password' -AsSecureString
$password = [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure))
$login = Invoke-Json 'POST' '/auth/v1/token?grant_type=password' @{ email = $email; password = $password } $null
$token = $login.access_token
$userId = $login.user.id
Write-Host "Logged in as $email" -ForegroundColor Green

# 3. AI consent (NFR-08); without it the function answers 403
Invoke-Json 'PATCH' "/rest/v1/profiles?id=eq.$userId" @{ ai_consent_at = (Get-Date).ToUniversalTime().ToString('o') } $token | Out-Null

# 4. Lesson with 10 items (the same phrases as in the calibration runs)
$sentences = @(
    'Many students give up when they have to read long articles at night.',
    'Teachers should take into account how much sleep a student needs.',
    'I came across a useful website while reading about memory.',
    'She managed to figure out the rules of the game in ten minutes.',
    'We had to call off the trip because of the storm.',
    'My grandmother looks after the garden every morning.',
    'Losing the job turned out to be a blessing in disguise.',
    'He eats pizza only once in a blue moon.',
    'The scientists carried out several tests before the launch.',
    'Please point out any mistakes in my essay.'
)
$phrases = @('give up', 'take into account', 'came across', 'figure out', 'call off',
    'looks after', 'a blessing in disguise', 'once in a blue moon', 'carried out', 'point out')
$text = $sentences -join ' '

$lesson = Invoke-Json 'POST' '/rest/v1/lessons' @{ title = 'AI test lesson'; source_type = 'paste'; text = $text } $token @{ Prefer = 'return=representation' }
$lessonId = $lesson[0].id

$highlights = for ($i = 0; $i -lt $phrases.Count; $i++) {
    $start = $text.IndexOf($phrases[$i])
    @{ lesson_id = $lessonId; start_offset = $start; end_offset = $start + $phrases[$i].Length; text = $phrases[$i]; sentence = $sentences[$i] }
}
$saved = Invoke-Json 'POST' '/rest/v1/highlights' @($highlights) $token @{ Prefer = 'return=representation' }
$ids = @($saved | ForEach-Object { $_.id })

try {
    # 5. Call the function: one batch of 10 items
    Write-Host 'Calling generate-lesson with 10 items...'
    $timer = [Diagnostics.Stopwatch]::StartNew()
    $result = Invoke-Json 'POST' '/functions/v1/generate-lesson' @{ lesson_id = $lessonId; highlight_ids = $ids } $token
    $timer.Stop()

    # 6. Results
    $ready = @($result.items | Where-Object { $_.status -eq 'ready' })
    Write-Host ''
    foreach ($w in $ready) { Write-Host ("{0,-24} -> {1}" -f $w.base_form, $w.translation) }
    foreach ($f in $result.failed) { Write-Host "FAILED $($f.highlight_id): $($f.reason)" -ForegroundColor Yellow }
    Write-Host ''
    Write-Host ("Ready: {0} of 10   Failed: {1}   Time: {2:N1} s   Used today: {3} of {4}" -f `
        $ready.Count, @($result.failed).Count, $timer.Elapsed.TotalSeconds, $result.usage.used, $result.usage.limit) -ForegroundColor Green
}
catch {
    Write-Host "Function error: $($_.Exception.Message)" -ForegroundColor Red
    if ($_.ErrorDetails.Message) { Write-Host $_.ErrorDetails.Message -ForegroundColor Red }
}
finally {
    # 7. Clean up: deleting the lesson also deletes its highlights and notes
    Invoke-Json 'DELETE' "/rest/v1/lessons?id=eq.$lessonId" $null $token | Out-Null
    Write-Host 'Test lesson deleted.'
}
