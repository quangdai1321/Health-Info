// Do not migrate user content or old credentials between origins.
try {
  for (const key of ["khoa_gemini","giong_gemini","dia_chi_ollama"]) localStorage.removeItem(key);
} catch {}
