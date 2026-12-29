/* =========================================================
   Projet 5 — Pierre · Feuille · Ciseaux
   JavaScript ES6+ pur : aucun framework, aucun script inline.

   Règles du jeu :
     - Pierre bat Ciseaux, Feuille bat Pierre, Ciseaux bat Feuille.
     - Premier à 5 points gagne la partie.
     - Les égalités sont comptées à part (elles n'apportent pas de point).
   ========================================================= */

"use strict";

/* ---------------------------------------------------------
   1. CONSTANTES DE JEU
--------------------------------------------------------- */
const WINNING_SCORE = 5;

// Chaque coup connaît son emoji et le coup qu'il bat
const CHOICES = {
  pierre: { label: "Pierre", icon: "🪨", beats: "ciseaux" },
  feuille: { label: "Feuille", icon: "🍃", beats: "pierre" },
  ciseaux: { label: "Ciseaux", icon: "✂️", beats: "feuille" },
};

const CHOICE_KEYS = Object.keys(CHOICES);

const OUTCOMES = {
  win: { label: "Gagné", className: "is-win" },
  lose: { label: "Perdu", className: "is-lose" },
  draw: { label: "Égalité", className: "is-draw" },
};

/* ---------------------------------------------------------
   2. ÉTAT DE LA PARTIE
--------------------------------------------------------- */
const matchState = {
  playerScore: 0,
  computerScore: 0,
  drawCount: 0,
  roundNumber: 0,
  history: [],
  isOver: false,
};

/* ---------------------------------------------------------
   3. RÉFÉRENCES DOM
--------------------------------------------------------- */
const choiceButtons = Array.from(document.querySelectorAll("[data-choice]"));

const playerChoiceDisplay = document.getElementById("player-choice");
const computerChoiceDisplay = document.getElementById("computer-choice");
const roundResultDisplay = document.getElementById("round-result");

const playerScoreDisplay = document.getElementById("player-score");
const computerScoreDisplay = document.getElementById("computer-score");
const drawScoreDisplay = document.getElementById("draw-score");

const matchBanner = document.getElementById("match-banner");
const bannerTitle = document.getElementById("banner-title");
const bannerText = document.getElementById("banner-text");

const historyLog = document.getElementById("history-log");
const historyCount = document.getElementById("history-count");
const historyEmpty = document.getElementById("history-empty");

const replayButton = document.getElementById("replay-button");
const resetButton = document.getElementById("reset-button");

/* ---------------------------------------------------------
   4. LOGIQUE DE JEU
--------------------------------------------------------- */

// Coup aléatoire de l'ordinateur (équiprobable)
function getComputerChoice() {
  const randomIndex = Math.floor(Math.random() * CHOICE_KEYS.length);
  return CHOICE_KEYS[randomIndex];
}

// Détermine l'issue de la manche du point de vue du joueur
function getRoundOutcome(playerChoice, computerChoice) {
  if (playerChoice === computerChoice) {
    return "draw";
  }

  // Le joueur gagne si son coup bat celui de l'ordinateur
  return CHOICES[playerChoice].beats === computerChoice ? "win" : "lose";
}

/* ---------------------------------------------------------
   5. MISE À JOUR DE L'INTERFACE
--------------------------------------------------------- */

// Redémarre une animation CSS en réappliquant la classe
function restartAnimation(element, animationClass) {
  element.classList.remove(animationClass);
  // Forcer un reflow garantit que l'animation repart bien de zéro
  void element.offsetWidth;
  element.classList.add(animationClass);
}

// Affiche les deux coups dans l'arène
function showChoices(playerChoice, computerChoice) {
  playerChoiceDisplay.textContent = CHOICES[playerChoice].icon;
  computerChoiceDisplay.textContent = CHOICES[computerChoice].icon;

  restartAnimation(playerChoiceDisplay, "is-playing");
  restartAnimation(computerChoiceDisplay, "is-playing");
}

// Affiche le verdict de la manche avec la couleur correspondante
function showRoundResult(outcome) {
  roundResultDisplay.classList.remove(
    OUTCOMES.win.className,
    OUTCOMES.lose.className,
    OUTCOMES.draw.className
  );
  roundResultDisplay.classList.add(OUTCOMES[outcome].className);
  roundResultDisplay.textContent = `Manche ${matchState.roundNumber} : ${OUTCOMES[outcome].label} !`;
}

// Met à jour le tableau de score et anime le chiffre qui a bougé
function updateScoreboard(changedSide) {
  playerScoreDisplay.textContent = matchState.playerScore;
  computerScoreDisplay.textContent = matchState.computerScore;
  drawScoreDisplay.textContent = matchState.drawCount;

  const targetDisplay = {
    player: playerScoreDisplay,
    computer: computerScoreDisplay,
    draws: drawScoreDisplay,
  }[changedSide];

  if (targetDisplay) {
    restartAnimation(targetDisplay, "is-updated");
  }
}

// Ajoute la manche en tête de l'historique
function addToHistory(playerChoice, computerChoice, outcome) {
  const entry = {
    round: matchState.roundNumber,
    playerChoice,
    computerChoice,
    outcome,
  };

  matchState.history.unshift(entry);

  const listItem = document.createElement("li");
  listItem.className = `history__item ${OUTCOMES[outcome].className}`;

  const roundSpan = document.createElement("span");
  roundSpan.className = "history__round";
  roundSpan.textContent = `#${entry.round}`;

  const duelSpan = document.createElement("span");
  duelSpan.className = "history__duel";
  duelSpan.textContent =
    `${CHOICES[playerChoice].icon} ${CHOICES[playerChoice].label}` +
    ` vs ${CHOICES[computerChoice].icon} ${CHOICES[computerChoice].label}`;

  const outcomeSpan = document.createElement("span");
  outcomeSpan.className = "history__outcome";
  outcomeSpan.textContent = OUTCOMES[outcome].label;

  listItem.appendChild(roundSpan);
  listItem.appendChild(duelSpan);
  listItem.appendChild(outcomeSpan);

  historyLog.insertBefore(listItem, historyLog.firstChild);

  historyCount.textContent =
    `${matchState.history.length} manche${matchState.history.length > 1 ? "s" : ""}`;
  historyEmpty.hidden = true;
}

// Désactive / réactive les boutons de choix
function setChoicesDisabled(disabled) {
  choiceButtons.forEach((button) => {
    button.disabled = disabled;
  });
}

// Termine la partie et affiche la bannière
function endMatch(winner) {
  matchState.isOver = true;
  setChoicesDisabled(true);

  const playerWon = winner === "player";

  bannerTitle.textContent = playerWon ? "Vous remportez la partie ! 🎉" : "L'ordinateur gagne la partie…";
  bannerText.textContent = playerWon
    ? `Score final : ${matchState.playerScore} à ${matchState.computerScore}. Beau jeu !`
    : `Score final : ${matchState.computerScore} à ${matchState.playerScore}. Relevez le défi !`;

  matchBanner.hidden = false;
  roundResultDisplay.classList.remove("is-win", "is-lose", "is-draw");
  roundResultDisplay.classList.add(playerWon ? "is-win" : "is-lose");
  roundResultDisplay.textContent = "Partie terminée — le premier à 5 points a gagné.";

  // On guide l'utilisateur vers le bouton « Rejouer »
  replayButton.focus();
}

/* ---------------------------------------------------------
   6. DÉROULEMENT D'UNE MANCHE
--------------------------------------------------------- */
function playRound(playerChoice) {
  // Sécurité : plus de manche possible après la victoire
  if (matchState.isOver || !CHOICES[playerChoice]) {
    return;
  }

  const computerChoice = getComputerChoice();
  const outcome = getRoundOutcome(playerChoice, computerChoice);

  matchState.roundNumber += 1;

  // Mise à jour des scores
  if (outcome === "win") {
    matchState.playerScore += 1;
  } else if (outcome === "lose") {
    matchState.computerScore += 1;
  } else {
    matchState.drawCount += 1;
  }

  // Rendu de la manche
  showChoices(playerChoice, computerChoice);
  showRoundResult(outcome);
  updateScoreboard(outcome === "win" ? "player" : outcome === "lose" ? "computer" : "draws");
  addToHistory(playerChoice, computerChoice, outcome);

  // Retour visuel sur le bouton cliqué
  const clickedButton = choiceButtons.find(
    (button) => button.dataset.choice === playerChoice
  );

  if (clickedButton) {
    restartAnimation(clickedButton, "is-selected");
  }

  // Fin de partie si l'un des deux atteint le score maximal
  if (matchState.playerScore >= WINNING_SCORE) {
    endMatch("player");
  } else if (matchState.computerScore >= WINNING_SCORE) {
    endMatch("computer");
  }
}

/* ---------------------------------------------------------
   7. RÉINITIALISATION COMPLÈTE
--------------------------------------------------------- */
function resetMatch() {
  matchState.playerScore = 0;
  matchState.computerScore = 0;
  matchState.drawCount = 0;
  matchState.roundNumber = 0;
  matchState.history = [];
  matchState.isOver = false;

  // Interface remise à zéro
  playerChoiceDisplay.textContent = "❔";
  computerChoiceDisplay.textContent = "❔";

  roundResultDisplay.classList.remove("is-win", "is-lose", "is-draw");
  roundResultDisplay.textContent = "Choisissez votre coup pour commencer.";

  playerScoreDisplay.textContent = "0";
  computerScoreDisplay.textContent = "0";
  drawScoreDisplay.textContent = "0";

  historyLog.textContent = "";
  historyCount.textContent = "0 manche";
  historyEmpty.hidden = false;

  matchBanner.hidden = true;
  setChoicesDisabled(false);
}

// Place le focus sur le premier choix (utile après une réinitialisation
// explicite, pas au chargement de la page)
function focusFirstChoice() {
  if (choiceButtons.length > 0) {
    choiceButtons[0].focus();
  }
}

/* ---------------------------------------------------------
   8. ÉCOUTEURS D'ÉVÉNEMENTS
--------------------------------------------------------- */

// Un écouteur unique sur le conteneur : délégation d'événements
document.querySelector(".choices__buttons").addEventListener("click", (event) => {
  const clickedButton = event.target.closest("[data-choice]");

  if (clickedButton) {
    playRound(clickedButton.dataset.choice);
  }
});

replayButton.addEventListener("click", () => {
  resetMatch();
  focusFirstChoice();
});

resetButton.addEventListener("click", () => {
  resetMatch();
  focusFirstChoice();
});

/* ---------------------------------------------------------
   INITIALISATION
--------------------------------------------------------- */
resetMatch();
