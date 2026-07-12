import * as crypto from 'crypto';

export function geraCodigo(comprimento: number): string {
  const resultado: string[] = [];
  const caracteres = 'abcdefghijklmnopqrstuvwxyz0123456789';

  for (let i = 0; i < comprimento; i++) {
    const randChar: number = crypto.randomInt(0, caracteres.length);
    resultado.push(caracteres.charAt(randChar));
  }
  
  return resultado.join('');
}
