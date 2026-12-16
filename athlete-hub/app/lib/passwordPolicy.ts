/**
 * S-07: password policy allineata al backend
 * (AthleteHub/backend/Shared/Infrastructure/PasswordPolicy.cs).
 * Regole: minimo 10 caratteri, almeno una lettera e una cifra,
 * non coincidente con l'email (confronto case-insensitive).
 * Se il backend cambia, va aggiornato anche qui (e i test AuthApi.Tests).
 */
export function isStrongPassword(password: string, email?: string): boolean {
  if (!password || password.length < 10)
    return false

  if (!/\p{L}/u.test(password) || !/\p{Nd}/u.test(password))
    return false

  if (email && password.toLowerCase() === email.trim().toLowerCase())
    return false

  return true
}
