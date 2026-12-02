// The account pages' text (team rule: UI text lives in constants/).
import {
  NAME_MAX_LENGTH,
  NAME_MIN_LENGTH,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
} from './account'

export const ACCOUNT_TEXT = {
  title: 'Contul meu',
  tabsLabel: 'Intră sau creează un cont',
  signInTab: 'Intră',
  signUpTab: 'Cont nou',
  name: 'Nume',
  email: 'Email',
  password: 'Parolă',
  passwordConfirm: 'Confirmă parola',
  passwordHint: `Cel puțin ${PASSWORD_MIN_LENGTH} caractere.`,
  signIn: 'Intră în cont',
  signingIn: 'Se verifică…',
  signUp: 'Creează contul',
  signingUp: 'Se creează contul…',
  signOut: 'Ieși din cont',
  google: 'Continuă cu Google',
  googleOpening: 'Se deschide Google…',
  or: 'sau',
  signedInAs: (name: string) => `Bună, ${name}!`,
  signedInEmail: (email: string) => `Ești conectat cu ${email}.`,
  checking: 'Se verifică contul…',
  loadError: 'Nu am putut deschide contul. Verifică conexiunea și încearcă din nou.',
  headerSignedOut: 'Cont',
  headerSignedOutLabel: 'Intră în cont',
  headerSignedInLabel: (name: string) => `Contul meu: ${name}`,
  noName: 'client',
  signInToContinue: 'Intră în cont ca să continui.',
  ordersLink: 'Comenzile mele',
}

/** Shown under a field that does not pass the form's checks. */
export const ACCOUNT_FIELD_ERRORS = {
  nameLength: `Numele trebuie să aibă între ${NAME_MIN_LENGTH} și ${NAME_MAX_LENGTH} caractere.`,
  nameCharacters: 'Numele conține caractere care nu sunt permise.',
  email: 'Scrie o adresă de email validă, de forma nume@exemplu.ro.',
  passwordRequired: 'Scrie parola.',
  passwordLength: `Parola trebuie să aibă între ${PASSWORD_MIN_LENGTH} și ${PASSWORD_MAX_LENGTH} caractere.`,
  passwordMismatch: 'Parolele nu coincid.',
}

/** Firebase Auth error codes, translated. Sign-in never says which of email or password was wrong. */
export const AUTH_ERROR_TEXT = {
  'auth/email-already-in-use':
    'Există deja un cont cu acest email. Intră în cont sau folosește alt email.',
  'auth/invalid-email': ACCOUNT_FIELD_ERRORS.email,
  'auth/weak-password': ACCOUNT_FIELD_ERRORS.passwordLength,
  'auth/invalid-credential': 'Email sau parolă greșită.',
  'auth/invalid-login-credentials': 'Email sau parolă greșită.',
  'auth/wrong-password': 'Email sau parolă greșită.',
  'auth/user-not-found': 'Email sau parolă greșită.',
  'auth/user-disabled': 'Acest cont a fost dezactivat.',
  'auth/too-many-requests': 'Prea multe încercări. Așteaptă puțin și încearcă din nou.',
  'auth/popup-blocked':
    'Browserul a blocat fereastra Google. Permite ferestrele pop-up pentru acest site și încearcă din nou.',
  'auth/account-exists-with-different-credential':
    'Ai deja un cont cu acest email, creat cu parolă. Intră cu emailul și parola.',
  'auth/operation-not-allowed': 'Această metodă de autentificare nu e pornită încă.',
  'auth/configuration-not-found': 'Această metodă de autentificare nu e pornită încă.',
  'auth/unauthorized-domain':
    'Autentificarea cu Google nu e permisă pe această adresă a magazinului.',
  'auth/network-request-failed':
    'Nu am putut ajunge la server. Verifică conexiunea și încearcă din nou.',
  unknown: 'Ceva n-a mers. Încearcă din nou.',
} as const
