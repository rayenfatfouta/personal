/* =========================================================
   Projet 4 — Convertisseur 4-en-1
   JavaScript ES6+ pur : aucun framework, aucun script inline.

   Structure des données :
     Chaque catégorie possède une liste d'unités et une
     fonction de conversion. Deux familles coexistent :
       - conversions par facteur (devises, longueur, masse)
       - conversion par formule (température)
   ========================================================= */

"use strict";

/* ---------------------------------------------------------
   1. DONNÉES DE CONVERSION
--------------------------------------------------------- */

// Facteurs : chaque valeur ramène l'unité vers l'unité de base
// (TND pour les devises, mètre pour la longueur, kilogramme pour la masse)
const CATEGORIES = {
  devises: {
    label: "Devises",
    baseUnit: "TND",
    units: [
      { id: "TND", label: "TND — Dinar tunisien", factor: 1 },
      { id: "EUR", label: "EUR — Euro", factor: 3.35 },
      { id: "USD", label: "USD — Dollar américain", factor: 3.15 },
      { id: "GBP", label: "GBP — Livre sterling", factor: 3.9 },
    ],
    references: [
      "1 EUR = 3,35 TND",
      "1 USD = 3,15 TND",
      "1 GBP = 3,90 TND",
      "1 TND = 1 TND",
    ],
  },

  longueur: {
    label: "Longueur",
    baseUnit: "m",
    units: [
      { id: "m", label: "m — Mètre", factor: 1 },
      { id: "km", label: "km — Kilomètre", factor: 1000 },
      { id: "cm", label: "cm — Centimètre", factor: 0.01 },
      { id: "mi", label: "mi — Mile", factor: 1609.344 },
    ],
    references: [
      "1 km = 1 000 m",
      "1 m = 100 cm",
      "1 mi = 1 609,344 m",
      "1 cm = 0,01 m",
    ],
  },

  masse: {
    label: "Masse",
    baseUnit: "kg",
    units: [
      { id: "kg", label: "kg — Kilogramme", factor: 1 },
      { id: "g", label: "g — Gramme", factor: 0.001 },
      { id: "lb", label: "lb — Livre", factor: 0.45359237 },
      { id: "oz", label: "oz — Once", factor: 0.028349523125 },
    ],
    references: [
      "1 kg = 1 000 g",
      "1 lb = 0,4536 kg",
      "1 oz = 0,0283 kg",
      "1 g = 0,001 kg",
    ],
  },

  temperature: {
    label: "Température",
    baseUnit: "°C",
    // Pas de facteur : chaque unité a sa propre formule
    units: [
      { id: "C", label: "°C — Celsius" },
      { id: "F", label: "°F — Fahrenheit" },
      { id: "K", label: "K — Kelvin" },
    ],
    references: [
      "0 °C = 32 °F",
      "0 °C = 273,15 K",
      "100 °C = 212 °F",
      "-40 °C = -40 °F",
    ],
  },
};

/* ---------------------------------------------------------
   2. FONCTIONS DE CONVERSION
--------------------------------------------------------- */

// Conversion générique : valeur × facteur(unité source) / facteur(unité cible)
function convertWithFactor(value, fromUnit, toUnit) {
  return (value * fromUnit.factor) / toUnit.factor;
}

// Température : d'abord vers Celsius, puis de Celsius vers la cible
function convertTemperature(value, fromId, toId) {
  const toCelsius = {
    C: (v) => v,
    F: (v) => (v - 32) * (5 / 9),
    K: (v) => v - 273.15,
  };

  const fromCelsius = {
    C: (v) => v,
    F: (v) => v * (9 / 5) + 32,
    K: (v) => v + 273.15,
  };

  return fromCelsius[toId](toCelsius[fromId](value));
}

// Applique la bonne méthode selon la catégorie
function convertValue(value, categoryId, fromId, toId) {
  const category = CATEGORIES[categoryId];
  const fromUnit = category.units.find((unit) => unit.id === fromId);
  const toUnit = category.units.find((unit) => unit.id === toId);

  if (!fromUnit || !toUnit) {
    return NaN;
  }

  if (categoryId === "temperature") {
    return convertTemperature(value, fromId, toId);
  }

  return convertWithFactor(value, fromUnit, toUnit);
}

/* ---------------------------------------------------------
   3. OUTILS DE MISE EN FORME
--------------------------------------------------------- */

// Accepte "12,5" et "12.5" : on remplace la virgule française par un point
function parseNumber(rawValue) {
  const normalized = rawValue.trim().replace(",", ".");

  if (normalized === "") {
    return NaN;
  }

  return Number(normalized);
}

// Arrondit proprement (4 décimales max) et formate en français
function formatNumber(value) {
  if (!Number.isFinite(value)) {
    return "—";
  }

  const rounded = Number(value.toFixed(4));

  return rounded.toLocaleString("fr-FR", {
    maximumFractionDigits: 4,
    minimumFractionDigits: 0,
  });
}

/* ---------------------------------------------------------
   4. RÉFÉRENCES DOM
--------------------------------------------------------- */
const tabList = document.querySelector('[role="tablist"]');
const tabs = Array.from(document.querySelectorAll('[role="tab"]'));
const panel = document.getElementById("converter-panel");

const valueInput = document.getElementById("converter-value");
const fromSelect = document.getElementById("unit-from");
const toSelect = document.getElementById("unit-to");
const swapButton = document.getElementById("swap-units");

const errorElement = document.getElementById("converter-error");
const resultValue = document.getElementById("result-value");
const resultFormula = document.getElementById("result-formula");
const referenceList = document.getElementById("reference-list");

let activeCategory = "devises";

/* ---------------------------------------------------------
   5. RENDU DES SÉLECTIONS ET DES RÉFÉRENCES
--------------------------------------------------------- */

// Remplit un <select> avec les unités de la catégorie
function populateSelect(selectElement, units, selectedId) {
  selectElement.textContent = "";

  units.forEach((unit) => {
    const option = document.createElement("option");
    option.value = unit.id;
    option.textContent = unit.label;
    selectElement.appendChild(option);
  });

  selectElement.value = selectedId;
}

// Affiche la table « X = Y » de la catégorie active
function renderReferences(category) {
  referenceList.textContent = "";

  category.references.forEach((line) => {
    const item = document.createElement("li");
    item.className = "reference__item";

    const [left, right] = line.split("=").map((part) => part.trim());

    const leftSpan = document.createElement("span");
    leftSpan.textContent = left;

    const rightSpan = document.createElement("strong");
    rightSpan.textContent = `= ${right}`;

    item.appendChild(leftSpan);
    item.appendChild(rightSpan);
    referenceList.appendChild(item);
  });
}

// Réinitialise les listes déroulantes lors d'un changement d'onglet
function renderCategory(categoryId) {
  const category = CATEGORIES[categoryId];

  // On choisit des unités différentes par défaut pour rendre le sens du swap visible
  const firstUnitId = category.units[0].id;
  const secondUnitId = category.units[1].id;

  populateSelect(fromSelect, category.units, firstUnitId);
  populateSelect(toSelect, category.units, secondUnitId);

  renderReferences(category);
  updateResult();
}

/* ---------------------------------------------------------
   6. CALCUL ET AFFICHAGE DU RÉSULTAT
--------------------------------------------------------- */
function updateResult() {
  const rawValue = valueInput.value;

  // --- Champ vide : état neutre, pas d'erreur ---
  if (rawValue.trim() === "") {
    valueInput.classList.remove("is-invalid");
    errorElement.textContent = "";
    resultValue.textContent = "—";
    resultFormula.textContent = "Saisissez une valeur pour lancer la conversion.";
    return;
  }

  const value = parseNumber(rawValue);

  // --- Valeur non numérique : erreur claire ---
  if (Number.isNaN(value)) {
    valueInput.classList.add("is-invalid");
    errorElement.textContent =
      "Veuillez saisir un nombre valide, par exemple 12,5 ou 40.";
    resultValue.textContent = "—";
    resultFormula.textContent = "En attente d'une saisie correcte…";
    return;
  }

  // --- Conversion réussie ---
  const converted = convertValue(
    value,
    activeCategory,
    fromSelect.value,
    toSelect.value
  );

  valueInput.classList.remove("is-invalid");
  errorElement.textContent = "";
  resultValue.textContent = `${formatNumber(converted)} ${toSelect.value}`;

  // Formule indicative : combien vaut 1 unité source dans l'unité cible
  const rate = convertValue(1, activeCategory, fromSelect.value, toSelect.value);
  resultFormula.textContent =
    `1 ${fromSelect.value} = ${formatNumber(rate)} ${toSelect.value} · ` +
    `saisi : ${formatNumber(value)} ${fromSelect.value}`;
}

/* ---------------------------------------------------------
   7. GESTION DES ONGLETS (pattern ARIA « tabs »)
--------------------------------------------------------- */
function activateTab(tabToActivate, moveFocus = false) {
  tabs.forEach((tab) => {
    const isActive = tab === tabToActivate;

    tab.classList.toggle("is-active", isActive);
    tab.setAttribute("aria-selected", String(isActive));
    // Seul l'onglet actif reçoit le focus clavier (tabindex="0")
    tab.tabIndex = isActive ? 0 : -1;
  });

  activeCategory = tabToActivate.dataset.category;
  panel.setAttribute("aria-labelledby", tabToActivate.id);

  if (moveFocus) {
    tabToActivate.focus();
  }

  renderCategory(activeCategory);
}

tabList.addEventListener("click", (event) => {
  const clickedTab = event.target.closest('[role="tab"]');

  if (clickedTab) {
    activateTab(clickedTab);
  }
});

// Navigation au clavier : flèches gauche/droite, début/fin
tabList.addEventListener("keydown", (event) => {
  const currentIndex = tabs.indexOf(document.activeElement);

  if (currentIndex === -1) {
    return;
  }

  let nextIndex = null;

  if (event.key === "ArrowRight" || event.key === "ArrowDown") {
    nextIndex = (currentIndex + 1) % tabs.length;
  } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
    nextIndex = (currentIndex - 1 + tabs.length) % tabs.length;
  } else if (event.key === "Home") {
    nextIndex = 0;
  } else if (event.key === "End") {
    nextIndex = tabs.length - 1;
  }

  if (nextIndex !== null) {
    event.preventDefault();
    activateTab(tabs[nextIndex], true);
  }
});

/* ---------------------------------------------------------
   8. ÉCOUTEURS DES CHAMPS
--------------------------------------------------------- */

// Conversion en temps réel
valueInput.addEventListener("input", updateResult);
fromSelect.addEventListener("change", updateResult);
toSelect.addEventListener("change", updateResult);

// Empêche l'envoi classique du formulaire (tout est calculé en JS)
document.getElementById("converter-form").addEventListener("submit", (event) => {
  event.preventDefault();
  updateResult();
});

// Bouton « Inverser » : échange les unités puis recalcule immédiatement
swapButton.addEventListener("click", () => {
  const previousFrom = fromSelect.value;
  fromSelect.value = toSelect.value;
  toSelect.value = previousFrom;

  updateResult();

  // Petit retour visuel pour confirmer l'action
  resultFormula.textContent = "Unités inversées ✔ · " + resultFormula.textContent;
});

/* ---------------------------------------------------------
   9. INITIALISATION
--------------------------------------------------------- */
renderCategory(activeCategory);
