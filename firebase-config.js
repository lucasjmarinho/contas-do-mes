// Configuração do Firebase (Console do Firebase → Configurações do projeto → Seus apps → Web).
// Estes valores NÃO são secretos: a proteção dos dados vem das regras do Firestore (firestore.rules)
// e do login. Enquanto firebaseConfig for null, o app funciona em "modo local" (só no aparelho).
export const firebaseConfig = null;

// Nome do documento compartilhado no Firestore (casas/<CASA>).
export const CASA = 'principal';
