/* =========================================================
   Projet 1 — CV / Portfolio
   JavaScript ES6+ pur : aucun framework, aucun script inline.
   Modules :
     1. Menu hamburger mobile
     2. Bascule de thème clair / sombre (localStorage)
     3. Bouton « retour en haut » au scroll
     4. Barres de compétences animées (IntersectionObserver)
     5. Validation du formulaire de contact
   ========================================================= */

"use strict";

/* ---------------------------------------------------------
   1. MENU HAMBURGER MOBILE
   Le menu est caché par le CSS ; on change juste la classe
   .is-open et l'attribut aria-expanded pour l'accessibilité.
--------------------------------------------------------- */
function initMobileMenu() {
  const toggleButton = document.getElementById("nav-toggle");
  const menu = document.getElementById("nav-menu");

  if (!toggleButton || !menu) {
    return; // Sécurité : rien à faire si le bloc n'existe pas
  }

  toggleButton.addEventListener("click", () => {
    const isOpen = menu.classList.toggle("is-open");
    toggleButton.setAttribute("aria-expanded", String(isOpen));
  });

  // On referme le menu quand un lien est cliqué (navigation par ancre)
  menu.querySelectorAll(".navbar__link").forEach((link) => {
    link.addEventListener("click", () => {
      menu.classList.remove("is-open");
      toggleButton.setAttribute("aria-expanded", "false");
    });
  });
}

/* ---------------------------------------------------------
   2. THÈME CLAIR / SOMBRE
   - La préférence est enregistrée dans localStorage.
   - On lit aussi la préférence système (prefers-color-scheme)
   lors de la toute première visite.
--------------------------------------------------------- */
const THEME_STORAGE_KEY = "rayen-portfolio-theme";

function initThemeToggle() {
  const themeButton = document.getElementById("theme-toggle");
  const themeLabel = document.getElementById("theme-toggle-text");

  if (!themeButton || !themeLabel) {
    return;
  }

  // --- Lecture du thème sauvegardé ou de la préférence système ---
  function getInitialTheme() {
    const savedTheme = localStorage.getItem(THEME_STORAGE_KEY);

    if (savedTheme === "dark" || savedTheme === "light") {
      return savedTheme;
    }

    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    return prefersDark ? "dark" : "light";
  }

  // --- Applique le thème sur la balise <html> et met à jour le bouton ---
  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);

    const isDark = theme === "dark";
    themeButton.setAttribute("aria-pressed", String(isDark));
    themeButton.setAttribute(
      "aria-label",
      isDark ? "Activer le mode clair" : "Activer le mode sombre"
    );
    themeLabel.textContent = isDark ? "Mode clair" : "Mode sombre";
  }

  applyTheme(getInitialTheme());

  // --- Clic sur le bouton : on inverse le thème et on le persiste ---
  themeButton.addEventListener("click", () => {
    const currentTheme = document.documentElement.getAttribute("data-theme");
    const nextTheme = currentTheme === "dark" ? "light" : "dark";

    localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
    applyTheme(nextTheme);
  });
}

/* ---------------------------------------------------------
   3. BOUTON « RETOUR EN HAUT »
   Visible uniquement après avoir défilé de 400 px.
--------------------------------------------------------- */
function initBackToTop() {
  const backButton = document.getElementById("back-to-top");

  if (!backButton) {
    return;
  }

  const VISIBILITY_THRESHOLD = 400;

  function updateVisibility() {
    const shouldShow = window.scrollY > VISIBILITY_THRESHOLD;
    backButton.classList.toggle("is-visible", shouldShow);
  }

  // Écoute du scroll, optimisée avec requestAnimationFrame
  let ticking = false;
  window.addEventListener("scroll", () => {
    if (ticking) {
      return;
    }
    ticking = true;
    window.requestAnimationFrame(() => {
      updateVisibility();
      ticking = false;
    });
  });

  backButton.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  updateVisibility(); // État initial
}

/* ---------------------------------------------------------
   4. BARRES DE COMPÉTENCES ANIMÉES
   Chaque .skill__fill possède un attribut data-level (0-100).
   IntersectionObserver déclenche l'animation à l'entrée
   dans le viewport, puis l'observer se désabonne.
--------------------------------------------------------- */
function initSkillBars() {
  const skillFills = document.querySelectorAll(".skill__fill");

  if (skillFills.length === 0) {
    return;
  }

  // Sans support d'IntersectionObserver : on affiche les valeurs directement
  if (!("IntersectionObserver" in window)) {
    skillFills.forEach((fill) => {
      fill.style.setProperty("--skill-level", `${fill.dataset.level}%`);
      fill.classList.add("is-animated");
    });
    return;
  }

  const observer = new IntersectionObserver(
    (entries, currentObserver) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) {
          return;
        }

        const fill = entry.target;
        const level = Number(fill.dataset.level) || 0;
        fill.style.setProperty("--skill-level", `${level}%`);
        fill.classList.add("is-animated");

        currentObserver.unobserve(fill); // Une seule animation par barre
      });
    },
    { threshold: 0.4 } // Déclenche à 40 % de visibilité
  );

  skillFills.forEach((fill) => observer.observe(fill));
}

/* ---------------------------------------------------------
   5. VALIDATION DU FORMULAIRE DE CONTACT
   Vérifications côté client uniquement (pas de backend) :
     - Nom : 2 caractères minimum
     - E-mail : expression régulière standard
     - Message : 10 caractères minimum
--------------------------------------------------------- */
function initContactForm() {
  const form = document.getElementById("contact-form");

  if (!form) {
    return;
  }

  const nameInput = document.getElementById("contact-name");
  const emailInput = document.getElementById("contact-email");
  const messageInput = document.getElementById("contact-message");
  const globalMessage = document.getElementById("form-message");

  // Expression régulière classique pour un e-mail
  const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  // --- Affiche une erreur sur un champ précis ---
  function setFieldError(input, errorId, errorMessage) {
    const errorElement = document.getElementById(errorId);

    input.classList.toggle("is-invalid", Boolean(errorMessage));
    input.setAttribute("aria-invalid", String(Boolean(errorMessage)));
    errorElement.textContent = errorMessage;
  }

  // --- Renvoie le message d'erreur d'un champ (chaîne vide = valide) ---
  function validateField(input) {
    const value = input.value.trim();

    if (input === nameInput) {
      if (value.length < 2) {
        return "Veuillez saisir au moins 2 caractères.";
      }
      return "";
    }

    if (input === emailInput) {
      if (value === "") {
        return "L'adresse e-mail est obligatoire.";
      }
      if (!EMAIL_REGEX.test(value)) {
        return "Format invalide, ex. : prenom.nom@exemple.com";
      }
      return "";
    }

    if (input === messageInput) {
      if (value.length < 10) {
        return "Le message doit contenir au moins 10 caractères.";
      }
      return "";
    }

    return "";
  }

  // --- Validation en temps réel dès que l'utilisateur sort du champ ---
  [nameInput, emailInput, messageInput].forEach((input) => {
    input.addEventListener("blur", () => {
      setFieldError(input, `error-${input.name}`, validateField(input));
    });
  });

  // --- Validation à la soumission ---
  form.addEventListener("submit", (event) => {
    event.preventDefault(); // Empêche le rechargement de la page

    const fields = [
      { input: nameInput, errorId: "error-name" },
      { input: emailInput, errorId: "error-email" },
      { input: messageInput, errorId: "error-message" },
    ];

    let firstInvalidInput = null;

    fields.forEach(({ input, errorId }) => {
      const errorMessage = validateField(input);
      setFieldError(input, errorId, errorMessage);

      if (errorMessage && !firstInvalidInput) {
        firstInvalidInput = input;
      }
    });

    globalMessage.classList.remove("is-success", "is-error");

    // --- Échec : on liste les erreurs et on focalise le 1er champ invalide ---
    if (firstInvalidInput) {
      globalMessage.textContent =
        "Le formulaire contient des erreurs. Veuillez les corriger.";
      globalMessage.classList.add("is-error");
      firstInvalidInput.focus();
      return;
    }

    // --- Succès : résumé clair, puis réinitialisation du formulaire ---
    globalMessage.textContent =
      `Merci ${nameInput.value.trim()} ! Votre message a bien été envoyé. ` +
      "Je vous répondrai dans les plus brefs délais.";
    globalMessage.classList.add("is-success");

    form.reset();

    [nameInput, emailInput, messageInput].forEach((input) => {
      setFieldError(input, `error-${input.name}`, "");
    });
  });
}

/* ---------------------------------------------------------
   INITIALISATION GÉNÉRALE
   Un seul point d'entrée : chaque module s'active
   indépendamment et se contente de quitter s'il manque
   un élément dans le HTML.
--------------------------------------------------------- */
document.addEventListener("DOMContentLoaded", () => {
  initMobileMenu();
  initThemeToggle();
  initBackToTop();
  initSkillBars();
  initContactForm();
});
