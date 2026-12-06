// Configuração do Firebase (Console do Firebase → Configurações do projeto → Seus apps → Web).
// Estes valores NÃO são secretos: a proteção dos dados vem das regras do Firestore (firestore.rules)
// e do login. Enquanto firebaseConfig for null, o app funciona em "modo local" (só no aparelho).
export const firebaseConfig = {
  apiKey: "AIzaSyC77P5-8_p2Al9Qn-z0XSzUtjlEKiq81x4",
  authDomain: "contas-do-mes-a329e.firebaseapp.com",
  projectId: "contas-do-mes-a329e",
  storageBucket: "contas-do-mes-a329e.firebasestorage.app",
  messagingSenderId: "919422079916",
  appId: "1:919422079916:web:19c4dec164e97523992009"
};

// Nome do documento compartilhado no Firestore (casas/<CASA>).
export const CASA = 'principal';
