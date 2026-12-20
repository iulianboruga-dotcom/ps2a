// Regulile de calcul pentru o rezervare (R1–R4 din specificație).
//   nopți    = data plecării − data sosirii
//   reducere = 5 % din valoare, dacă sejurul are peste 10 nopți (11 sau mai multe)
//   total    = valoare − reducere
//   avans    = 10 % din total
function calculeazaRezervare(tarifNoapte, dataSosire, dataPlecare) {
  const MS_PE_ZI = 24 * 60 * 60 * 1000;
  const nopti = Math.round((new Date(dataPlecare) - new Date(dataSosire)) / MS_PE_ZI);
  const brut = tarifNoapte * nopti;
  const reducere = nopti > 10 ? rotunjeste(brut * 0.05) : 0;
  const total = rotunjeste(brut - reducere);
  const avans = rotunjeste(total * 0.10);
  return { nopti, brut, reducere, total, avans };
}

// Rotunjire la 2 zecimale (bani).
function rotunjeste(suma) {
  return Math.round(suma * 100) / 100;
}

module.exports = { calculeazaRezervare, rotunjeste };
