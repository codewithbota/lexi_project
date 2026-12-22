// Interface texts in English. Screens take texts from here, never write them inline,
// so Kazakh and Russian (LEX-37) can be added as kk.ts and ru.ts without changing the screens.
export const en = {
  auth: {
    signInTitle: 'Welcome back',
    signInSubtitle: 'Log in to continue reading',
    signUpTitle: 'Create an account',
    signUpSubtitle: 'Learn English words while you read',
    name: 'Name',
    email: 'Email',
    password: 'Password',
    signIn: 'Log in',
    signUp: 'Sign up',
    signOut: 'Log out',
    noAccount: "Don't have an account? Sign up",
    haveAccount: 'Already have an account? Log in',
    checkEmail: 'Check your email to confirm the account, then log in.',
  },
  validation: {
    emailRequired: 'Enter your email',
    emailInvalid: 'Enter a valid email, for example name@mail.com',
    passwordRequired: 'Enter your password',
    passwordTooShort: 'Password must have at least 8 characters',
    nameTooLong: 'Name must have at most 50 characters',
  },
  errors: {
    wrongCredentials: 'Wrong email or password',
    emailTaken: 'An account with this email already exists',
    emailNotConfirmed: 'Please confirm your email first',
    tooManyRequests: 'Too many attempts. Wait a minute and try again',
    network: 'No internet connection. Check the connection and try again',
    unknown: 'Something went wrong. Try again',
  },
  home: {
    signedInAs: 'Signed in as',
  },
};
