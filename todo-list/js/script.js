/* =========================================================
   Projet 3 — To-Do List
   JavaScript ES6+ pur : aucun framework, aucun script inline.

   Architecture :
     - Un tableau `tasks` fait foi (état de l'application).
     - `render()` redessine entièrement la liste à partir de l'état.
     - Les événements sont délégués à la liste parente (delegation),
       donc les boutons créés dynamiquement fonctionnent aussi.
     - L'état est persisté dans localStorage à chaque modification.
   ========================================================= */

"use strict";

/* ---------------------------------------------------------
   CONSTANTES ET RÉFÉRENCES DOM
--------------------------------------------------------- */
const STORAGE_KEY = "rayen-todo-tasks";
const FILTERS = ["all", "active", "done"];

// État local : tableau de { id: number, text: string, done: boolean }
let tasks = loadTasks();
let currentFilter = "all";
let editingTaskId = null; // null = aucune tâche en cours d'édition

const taskForm = document.getElementById("task-form");
const taskInput = document.getElementById("task-input");
const taskInputError = document.getElementById("composer-error");
const taskList = document.getElementById("task-list");
const emptyMessage = document.getElementById("tasks-empty");
const counterElement = document.getElementById("task-counter");
const filterGroup = document.getElementById("filter-group");
const clearCompletedButton = document.getElementById("clear-completed");
const resetAllButton = document.getElementById("reset-all");
const statusElement = document.getElementById("app-status");

/* ---------------------------------------------------------
   PERSISTANCE (localStorage)
--------------------------------------------------------- */

// Lecture : on récupère un tableau valide, sinon on repart de zéro
function loadTasks() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return [];
    }

    const parsed = JSON.parse(raw);

    if (!Array.isArray(parsed)) {
      return [];
    }

    // On ne garde que les objets bien formés
    return parsed.filter(
      (task) =>
        typeof task === "object" &&
        task !== null &&
        typeof task.text === "string" &&
        typeof task.done === "boolean"
    );
  } catch (error) {
    // JSON corrompu : on n'écrase pas les données, on repart d'une liste vide
    console.warn("Données de tâches illisibles, réinitialisation :", error);
    return [];
  }
}

// Écriture : sauvegarde complète de l'état
function saveTasks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

/* ---------------------------------------------------------
   OUTILS
--------------------------------------------------------- */

// Génère un identifiant unique pour une nouvelle tâche
function createTaskId() {
  if (window.crypto && typeof window.crypto.randomUUID === "function") {
    return window.crypto.randomUUID();
  }
  return `task-${Date.now()}-${Math.floor(Math.random() * 100000)}`;
}

// Retourne les tâches correspondant au filtre actif
function getVisibleTasks() {
  if (currentFilter === "active") {
    return tasks.filter((task) => !task.done);
  }
  if (currentFilter === "done") {
    return tasks.filter((task) => task.done);
  }
  return tasks;
}

// Petit helper : crée un élément avec ses classes et attributs
function createHtmlElement(tagName, className, attributes = {}) {
  const element = document.createElement(tagName);

  if (className) {
    element.className = className;
  }

  Object.entries(attributes).forEach(([name, value]) => {
    element.setAttribute(name, value);
  });

  return element;
}

// Affiche un message temporaire sous les boutons d'action
function showStatus(message) {
  statusElement.textContent = message;
}

/* ---------------------------------------------------------
   RENDU (affichage)
--------------------------------------------------------- */

// Construit un élément <li> pour une tâche donnée
function buildTaskElement(task) {
  const listItem = createHtmlElement("li", "task", { "data-id": task.id });
  if (task.done) {
    listItem.classList.add("is-done");
  }

  const checkboxId = `task-check-${task.id}`;

  // Case à cocher + label associé (accessibilité)
  const checkbox = createHtmlElement("input", "task__checkbox", {
    type: "checkbox",
    id: checkboxId,
    "data-action": "toggle",
  });
  checkbox.checked = task.done;

  const checkboxLabel = createHtmlElement("label", "visually-hidden", {
    for: checkboxId,
  });
  checkboxLabel.textContent = `Marquer « ${task.text} » comme terminée`;

  listItem.appendChild(checkbox);
  listItem.appendChild(checkboxLabel);

  // --- Mode édition : un champ à la place du texte ---
  if (editingTaskId === task.id) {
    const editInputId = `task-edit-${task.id}`;
    const editLabel = createHtmlElement("label", "visually-hidden", {
      for: editInputId,
    });
    editLabel.textContent = "Modifier le texte de la tâche";

    const editInput = createHtmlElement("input", "task__edit-input", {
      type: "text",
      id: editInputId,
      "data-action": "edit-input",
      maxlength: "140",
    });
    editInput.value = task.text;

    listItem.appendChild(editLabel);
    listItem.appendChild(editInput);

    // Les boutons restent disponibles pendant l'édition
    listItem.appendChild(buildActionButton(task, "edit", "Terminer l'édition", "✔"));
    listItem.appendChild(buildActionButton(task, "delete", "Supprimer la tâche", "🗑️"));
    return listItem;
  }

  // --- Mode affichage normal ---
  const textSpan = createHtmlElement("span", "task__text", {
    "data-action": "edit",
    title: "Cliquer pour modifier cette tâche",
  });
  textSpan.textContent = task.text;

  listItem.appendChild(textSpan);
  listItem.appendChild(buildActionButton(task, "edit", "Modifier la tâche", "✏️"));
  listItem.appendChild(buildActionButton(task, "delete", "Supprimer la tâche", "🗑️"));

  return listItem;
}

// Construit un bouton d'action (modifier / supprimer)
function buildActionButton(task, action, accessibleLabel, visibleIcon) {
  const button = createHtmlElement(
    "button",
    `task__button task__button--${action}`,
    {
      type: "button",
      "data-action": action,
      "aria-label": `${accessibleLabel} : ${task.text}`,
    }
  );
  button.textContent = visibleIcon;
  return button;
}

// Met à jour le compteur de tâches actives
function updateCounter() {
  const activeCount = tasks.filter((task) => !task.done).length;
  const totalCount = tasks.length;

  if (totalCount === 0) {
    counterElement.textContent = "Aucune tâche pour l'instant.";
    return;
  }

  if (activeCount === 0) {
    counterElement.textContent = `Bravo ! ${totalCount} tâche${totalCount > 1 ? "s" : ""} terminée${totalCount > 1 ? "s" : ""}.`;
    return;
  }

  counterElement.textContent =
    `${activeCount} tâche${activeCount > 1 ? "s" : ""} active${activeCount > 1 ? "s" : ""}` +
    ` restante${activeCount > 1 ? "s" : ""} sur ${totalCount}.`;
}

// Redessine entièrement la liste + le compteur + l'état vide
function render() {
  taskList.textContent = ""; // On vide le conteneur (textContent est sûr)

  const visibleTasks = getVisibleTasks();

  visibleTasks.forEach((task) => {
    taskList.appendChild(buildTaskElement(task));
  });

  emptyMessage.hidden = visibleTasks.length > 0;

  if (visibleTasks.length === 0 && tasks.length > 0) {
    emptyMessage.textContent = "Aucune tâche ne correspond à ce filtre.";
  } else {
    emptyMessage.textContent =
      "Rien à afficher ici. Ajoutez votre première tâche ci-dessus !";
  }

  updateCounter();

  // Si une tâche est en édition, on place le curseur dedans
  if (editingTaskId !== null) {
    const editInput = taskList.querySelector(`[data-id="${editingTaskId}"] .task__edit-input`);
    if (editInput) {
      editInput.focus();
      editInput.select();
    }
  }
}

/* ---------------------------------------------------------
   ACTIONS SUR LES TÂCHES
--------------------------------------------------------- */

// Ajout d'une tâche depuis le formulaire (clic OU touche Entrée)
function addTask(rawText) {
  const text = rawText.trim();

  // Refus des valeurs vides ou composées uniquement d'espaces
  if (text === "") {
    taskInput.classList.add("is-invalid");
    taskInputError.textContent =
      "Impossible d'ajouter une tâche vide ou composée uniquement d'espaces.";
    taskInput.focus();
    return false;
  }

  taskInput.classList.remove("is-invalid");
  taskInputError.textContent = "";

  tasks.push({ id: createTaskId(), text, done: false });
  saveTasks();
  render();
  showStatus(`Tâche ajoutée : « ${text} »`);
  return true;
}

// Inverse l'état terminé / actif d'une tâche
function toggleTask(taskId) {
  const task = tasks.find((item) => item.id === taskId);

  if (!task) {
    return;
  }

  task.done = !task.done;
  saveTasks();
  render();
  showStatus(task.done ? "Tâche terminée ✔" : "Tâche remise en active.");
}

// Supprime une tâche
function deleteTask(taskId) {
  const task = tasks.find((item) => item.id === taskId);

  if (!task) {
    return;
  }

  tasks = tasks.filter((item) => item.id !== taskId);
  saveTasks();
  render();
  showStatus(`Tâche supprimée : « ${task.text} »`);
}

// Valide l'édition en ligne (Entrée, Échap ou perte de focus)
function commitEdit(taskId, newValue) {
  const task = tasks.find((item) => item.id === taskId);

  if (!task) {
    editingTaskId = null;
    render();
    return;
  }

  const text = newValue.trim();

  if (text === "") {
    // Un texte vide n'est pas autorisé : on annule l'édition
    editingTaskId = null;
    render();
    showStatus("Modification annulée : le texte ne peut pas être vide.");
    return;
  }

  task.text = text;
  editingTaskId = null;
  saveTasks();
  render();
  showStatus("Tâche modifiée ✔");
}

/* ---------------------------------------------------------
   ÉCOUTEURS D'ÉVÉNEMENTS
--------------------------------------------------------- */

// --- Formulaire d'ajout (clic sur le bouton OU touche Entrée) ---
taskForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const wasAdded = addTask(taskInput.value);

  if (wasAdded) {
    taskInput.value = ""; // Vide le champ seulement si l'ajout a réussi
    taskInput.focus();
  }
});

// Efface l'erreur dès que l'utilisateur retape dans le champ
taskInput.addEventListener("input", () => {
  taskInput.classList.remove("is-invalid");
  taskInputError.textContent = "";
});

// --- Délégation d'événements sur la liste des tâches ---
taskList.addEventListener("click", (event) => {
  const target = event.target.closest("[data-action]");

  if (!target) {
    return;
  }

  const listItem = target.closest(".task");
  const taskId = listItem ? listItem.dataset.id : null;

  if (!taskId) {
    return;
  }

  const action = target.dataset.action;

  if (action === "toggle") {
    toggleTask(taskId);
  } else if (action === "delete") {
    deleteTask(taskId);
  } else if (action === "edit") {
    // Édition déjà ouverte : le bouton ✔ valide la nouvelle saisie
    if (editingTaskId === taskId) {
      const editInput = taskList.querySelector(
        `[data-id="${taskId}"] .task__edit-input`
      );
      commitEdit(taskId, editInput ? editInput.value : "");
    } else {
      editingTaskId = taskId;
      render();
    }
  }
});

// Double-clic sur le texte = raccourci d'édition
taskList.addEventListener("dblclick", (event) => {
  if (editingTaskId !== null) {
    return; // Une seule tâche éditable à la fois
  }

  const textElement = event.target.closest('[data-action="edit"]');

  if (textElement) {
    const listItem = textElement.closest(".task");
    editingTaskId = listItem.dataset.id;
    render();
  }
});

// --- Clavier pendant l'édition en ligne ---
taskList.addEventListener("keydown", (event) => {
  if (event.target.dataset.action !== "edit-input") {
    return;
  }

  const listItem = event.target.closest(".task");
  const taskId = listItem.dataset.id;

  if (event.key === "Enter") {
    event.preventDefault(); // Empêche le retour à la ligne / soumission
    commitEdit(taskId, event.target.value);
  } else if (event.key === "Escape") {
    editingTaskId = null;
    render();
    showStatus("Modification annulée.");
  }
});

// Valider aussi si l'utilisateur clique ailleurs (blur)
taskList.addEventListener("focusout", (event) => {
  if (event.target.dataset.action !== "edit-input") {
    return;
  }

  // On laisse le temps aux événements Enter/Escape de s'exécuter
  const listItem = event.target.closest(".task");
  const taskId = listItem.dataset.id;
  const value = event.target.value;

  window.setTimeout(() => {
    if (editingTaskId === taskId) {
      commitEdit(taskId, value);
    }
  }, 120);
});

// --- Boutons de filtre ---
filterGroup.addEventListener("click", (event) => {
  const filterButton = event.target.closest("[data-filter]");

  if (!filterButton) {
    return;
  }

  const requestedFilter = filterButton.dataset.filter;

  if (!FILTERS.includes(requestedFilter)) {
    return;
  }

  currentFilter = requestedFilter;

  // Mise à jour visuelle + accessibilité des boutons
  filterGroup.querySelectorAll("[data-filter]").forEach((button) => {
    const isActive = button === filterButton;
    button.classList.toggle("is-active", isActive);
    button.setAttribute("aria-pressed", String(isActive));
  });

  render();
});

// --- Actions groupées ---
clearCompletedButton.addEventListener("click", () => {
  const completedCount = tasks.filter((task) => task.done).length;

  if (completedCount === 0) {
    showStatus("Aucune tâche terminée à supprimer.");
    return;
  }

  tasks = tasks.filter((task) => !task.done);
  saveTasks();
  render();
  showStatus(`${completedCount} tâche${completedCount > 1 ? "s" : ""} terminée${completedCount > 1 ? "s" : ""} supprimée${completedCount > 1 ? "s" : ""}.`);
});

resetAllButton.addEventListener("click", () => {
  if (tasks.length === 0) {
    showStatus("La liste est déjà vide.");
    return;
  }

  const confirmed = window.confirm(
    "Voulez-vous vraiment supprimer toutes les tâches ?"
  );

  if (!confirmed) {
    return;
  }

  tasks = [];
  editingTaskId = null;
  saveTasks();
  render();
  showStatus("Toutes les tâches ont été réinitialisées.");
});

/* ---------------------------------------------------------
   INITIALISATION
--------------------------------------------------------- */
render();
