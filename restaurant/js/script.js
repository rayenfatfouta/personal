/* =========================================================
   Projet 2 — Restaurant « Le Jasmin Numérique »
   JavaScript ES6+ pur : aucun framework, aucun script inline.
   Modules :
     1. Menu hamburger responsive
     2. Validation du formulaire de réservation + récapitulatif
   ========================================================= */

"use strict";

/* ---------------------------------------------------------
   1. MENU HAMBURGER
   Sur mobile, la liste .nav__menu est masquée par le CSS.
   On bascule la classe .is-open et l'attribut aria-expanded.
--------------------------------------------------------- */
function initHamburgerMenu() {
  const toggleButton = document.getElementById("nav-toggle");
  const menu = document.getElementById("nav-menu");

  if (!toggleButton || !menu) {
    return;
  }

  toggleButton.addEventListener("click", () => {
    const isOpen = menu.classList.toggle("is-open");
    toggleButton.setAttribute("aria-expanded", String(isOpen));
  });

  // Fermeture automatique après le clic sur un lien d'ancre
  menu.querySelectorAll(".nav__link").forEach((link) => {
    link.addEventListener("click", () => {
      menu.classList.remove("is-open");
      toggleButton.setAttribute("aria-expanded", "false");
    });
  });

  // Si l'on repasse en grand écran, on remet le menu dans son état initial
  const desktopQuery = window.matchMedia("(min-width: 56rem)");
  desktopQuery.addEventListener("change", (event) => {
    if (event.matches) {
      menu.classList.remove("is-open");
      toggleButton.setAttribute("aria-expanded", "false");
    }
  });
}

/* ---------------------------------------------------------
   2. RÉSERVATION
   Règles imposées :
     - Nom non vide
     - Date valide ET dans le futur
     - Nombre de personnes entre 1 et 20
   En cas de succès, un récapitulatif est affiché.
--------------------------------------------------------- */
function initReservationForm() {
  const form = document.getElementById("reservation-form");

  if (!form) {
    return;
  }

  const nameInput = document.getElementById("guest-name");
  const dateInput = document.getElementById("reservation-date");
  const timeInput = document.getElementById("reservation-time");
  const guestsInput = document.getElementById("guest-count");
  const occasionInput = document.getElementById("reservation-occasion");
  const noteInput = document.getElementById("reservation-note");
  const globalMessage = document.getElementById("reservation-message");

  const summaryPlaceholder = document.getElementById("summary-placeholder");
  const summaryList = document.getElementById("summary-list");

  // --- Utilitaires de date ------------------------------------

  // Convertit "2026-05-12" en objet Date local (sans décalage horaire)
  function parseDateInput(value) {
    const [year, month, day] = value.split("-").map(Number);
    return new Date(year, month - 1, day);
  }

  // Retourne le jour d'aujourd'hui à minuit (heure locale)
  function getTodayAtMidnight() {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }

  // Applique la date du jour comme borne minimale du champ date
  function toInputDateString(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  dateInput.min = toInputDateString(getTodayAtMidnight());

  // --- Gestion des erreurs de champ --------------------------
  function setFieldError(input, errorId, errorMessage) {
    const errorElement = document.getElementById(errorId);
    input.classList.toggle("is-invalid", Boolean(errorMessage));
    input.setAttribute("aria-invalid", String(Boolean(errorMessage)));
    errorElement.textContent = errorMessage;
  }

  // --- Validation d'un seul champ ----------------------------
  function validateName() {
    if (nameInput.value.trim() === "") {
      return "Le nom est obligatoire.";
    }
    return "";
  }

  function validateDate() {
    const value = dateInput.value;

    if (value === "") {
      return "Veuillez choisir une date.";
    }

    const chosenDate = parseDateInput(value);
    if (Number.isNaN(chosenDate.getTime())) {
      return "La date saisie n'est pas valide.";
    }

    if (chosenDate < getTodayAtMidnight()) {
      return "La date doit être aujourd'hui ou dans le futur.";
    }

    return "";
  }

  function validateGuests() {
    const rawValue = guestsInput.value.trim();

    if (rawValue === "") {
      return "Indiquez le nombre de personnes.";
    }

    const count = Number(rawValue);

    if (!Number.isInteger(count)) {
      return "Le nombre de personnes doit être un entier.";
    }

    if (count < 1 || count > 20) {
      return "Entre 1 et 20 personnes uniquement.";
    }

    return "";
  }

  // --- Validation à la soumission ----------------------------
  form.addEventListener("submit", (event) => {
    event.preventDefault(); // Pas de rechargement de page

    const checks = [
      { input: nameInput, errorId: "error-guest-name", validate: validateName },
      { input: dateInput, errorId: "error-reservation-date", validate: validateDate },
      { input: guestsInput, errorId: "error-guest-count", validate: validateGuests },
    ];

    let firstInvalidInput = null;

    checks.forEach(({ input, errorId, validate }) => {
      const errorMessage = validate();
      setFieldError(input, errorId, errorMessage);

      if (errorMessage && !firstInvalidInput) {
        firstInvalidInput = input;
      }
    });

    globalMessage.classList.remove("is-success", "is-error");

    // --- Échec : message global + focus sur le premier champ fautif ---
    if (firstInvalidInput) {
      globalMessage.textContent =
        "Votre réservation n'est pas complète : corrigez les champs signalés.";
      globalMessage.classList.add("is-error");
      firstInvalidInput.focus();
      return;
    }

    // --- Succès : on remplit le récapitulatif --------------------
    const chosenDate = parseDateInput(dateInput.value);
    const formattedDate = chosenDate.toLocaleDateString("fr-FR", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    });

    document.getElementById("summary-name").textContent = nameInput.value.trim();
    document.getElementById("summary-date").textContent = formattedDate;
    document.getElementById("summary-time").textContent = timeInput.value;
    document.getElementById("summary-guests").textContent =
      `${guestsInput.value} personne${Number(guestsInput.value) > 1 ? "s" : ""}`;
    document.getElementById("summary-occasion").textContent = occasionInput.value;
    document.getElementById("summary-note").textContent =
      noteInput.value.trim() || "Aucune note";

    summaryPlaceholder.hidden = true;
    summaryList.hidden = false;

    globalMessage.textContent =
      `Table réservée au nom de ${nameInput.value.trim()} ! ` +
      `À ${formattedDate} à ${timeInput.value}.`;
    globalMessage.classList.add("is-success");
  });

  // --- Réinitialise l'erreur d'un champ dès qu'on le modifie ---
  [
    { input: nameInput, errorId: "error-guest-name" },
    { input: dateInput, errorId: "error-reservation-date" },
    { input: guestsInput, errorId: "error-guest-count" },
  ].forEach(({ input, errorId }) => {
    input.addEventListener("input", () => setFieldError(input, errorId, ""));
  });
}

/* ---------------------------------------------------------
   INITIALISATION GÉNÉRALE
--------------------------------------------------------- */
document.addEventListener("DOMContentLoaded", () => {
  initHamburgerMenu();
  initReservationForm();
});
