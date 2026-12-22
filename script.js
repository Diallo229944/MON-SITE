(() => {
  "use strict";

  const STORAGE_KEY = "cliento.clients.v1";
  const avatarStyles = [
    "background:#eef1fb;color:#6574a9",
    "background:#faeee8;color:#b5775f",
    "background:#ecf5eb;color:#68916d",
    "background:#f4edf8;color:#9675ae",
    "background:#fbf4e5;color:#af914c",
    "background:#eaf3f5;color:#5e8e98"
  ];

  const toLocalDateString = (date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  };

  const dateDaysAgo = (days) => {
    const date = new Date();
    date.setDate(date.getDate() - days);
    return toLocalDateString(date);
  };

  const initialClients = [
    { id: "c-001", name: "Sophie Bernard", email: "sophie.bernard@example.fr", phone: "06 14 28 39 52", company: "Maison Bertille", status: "Actif", revenue: 4280, lastContact: dateDaysAgo(1), notes: "Préfère être contactée par e-mail." },
    { id: "c-002", name: "Thomas Leroy", email: "thomas.leroy@example.fr", phone: "06 32 51 84 07", company: "Studio Lumen", status: "Prospect", revenue: 1250, lastContact: dateDaysAgo(3), notes: "À relancer pour le devis." },
    { id: "c-003", name: "Emma Petit", email: "emma.petit@example.fr", phone: "07 81 20 46 13", company: "Atelier Pollen", status: "Actif", revenue: 7920, lastContact: dateDaysAgo(5), notes: "" },
    { id: "c-004", name: "Lucas Moreau", email: "lucas.moreau@example.fr", phone: "06 73 08 92 11", company: "Moreau & Fils", status: "Inactif", revenue: 860, lastContact: dateDaysAgo(28), notes: "Ancien client, à recontacter au printemps." },
    { id: "c-005", name: "Léa Fontaine", email: "lea.fontaine@example.fr", phone: "06 25 43 90 18", company: "Les Éditions du Parc", status: "Actif", revenue: 3150, lastContact: dateDaysAgo(2), notes: "" },
    { id: "c-006", name: "Hugo Garnier", email: "hugo.garnier@example.fr", phone: "07 62 34 19 80", company: "Garnier Conseil", status: "Prospect", revenue: 0, lastContact: dateDaysAgo(7), notes: "Premier rendez-vous effectué." }
  ];

  const elements = {
    rows: document.getElementById("client-rows"),
    search: document.getElementById("search-input"),
    modal: document.getElementById("client-modal"),
    form: document.getElementById("client-form"),
    emptyState: document.getElementById("empty-state"),
    toast: document.getElementById("toast"),
    formError: document.getElementById("form-error")
  };

  let clients = loadClients();
  let activeFilter = "all";
  let sortAscending = true;
  let toastTimer;
  let lastFocusedElement;

  function loadClients() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === null) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(initialClients));
        return initialClients;
      }
      const parsed = JSON.parse(saved);
      if (!Array.isArray(parsed)) throw new Error("Le carnet de clients enregistré est invalide.");
      return parsed;
    } catch (error) {
      console.error("Impossible de charger les clients enregistrés.", error);
      return initialClients;
    }
  }

  function saveClients() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(clients));
    } catch (error) {
      console.error("Impossible d’enregistrer les clients dans le navigateur.", error);
      showToast("La sauvegarde locale a échoué. Vérifiez les paramètres de votre navigateur.");
    }
  }

  function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, (character) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[character]);
  }

  function initials(name) {
    return String(name || "?").trim().split(/\s+/).slice(0, 2).map((part) => part.charAt(0)).join("").toUpperCase();
  }

  function formatCurrency(value) {
    return new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(Number(value) || 0);
  }

  function formatDate(value) {
    if (!value) return "—";
    const date = new Date(`${value}T12:00:00`);
    if (Number.isNaN(date.getTime())) return "—";
    return new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", year: "numeric" }).format(date);
  }

  function getVisibleClients() {
    const query = elements.search.value.trim().toLocaleLowerCase("fr");
    return clients
      .filter((client) => activeFilter === "all" || client.status === activeFilter)
      .filter((client) => {
        if (!query) return true;
        return [client.name, client.email, client.company].some((value) =>
          String(value || "").toLocaleLowerCase("fr").includes(query)
        );
      })
      .sort((a, b) => {
        const comparison = String(a.name || "").localeCompare(String(b.name || ""), "fr", { sensitivity: "base" });
        return sortAscending ? comparison : -comparison;
      });
  }

  function renderRows() {
    const visibleClients = getVisibleClients();
    elements.rows.innerHTML = visibleClients.map((client) => {
      const color = avatarStyles[clients.indexOf(client) % avatarStyles.length];
      const statusClass = client.status === "Actif" ? "actif" : client.status === "Prospect" ? "prospect" : "inactif";
      return `
        <tr>
          <td><div class="client-cell"><span class="client-avatar" style="${color}">${escapeHtml(initials(client.name))}</span><span class="client-identity"><span class="client-name">${escapeHtml(client.name)}</span><span class="client-email">${escapeHtml(client.email)}</span></span></div></td>
          <td><span class="status-badge status-${statusClass}">${escapeHtml(client.status)}</span></td>
          <td class="company-cell">${escapeHtml(client.company || "—")}</td>
          <td class="contact-date">${escapeHtml(formatDate(client.lastContact))}</td>
          <td class="revenue-cell">${escapeHtml(formatCurrency(client.revenue))}</td>
          <td><div class="row-actions">
            <button class="row-action" type="button" data-action="edit" data-id="${escapeHtml(client.id)}" aria-label="Modifier ${escapeHtml(client.name)}" title="Modifier"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z"/></svg></button>
            <button class="row-action delete" type="button" data-action="delete" data-id="${escapeHtml(client.id)}" aria-label="Supprimer ${escapeHtml(client.name)}" title="Supprimer"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M10 11v6m4-6v6M5 7l1 14h12l1-14M9 7V4h6v3"/></svg></button>
          </div></td>
        </tr>`;
    }).join("");

    elements.emptyState.hidden = visibleClients.length > 0;
    elements.rows.closest("table").hidden = visibleClients.length === 0;
    document.getElementById("table-count").textContent = String(visibleClients.length);
    const total = clients.length;
    document.getElementById("table-summary").textContent = visibleClients.length === total
      ? `${total} client${total > 1 ? "s" : ""} au total`
      : `${visibleClients.length} client${visibleClients.length > 1 ? "s" : ""} affiché${visibleClients.length > 1 ? "s" : ""} sur ${total}`;
  }

  function renderStats() {
    const activeCount = clients.filter((client) => client.status === "Actif").length;
    const prospectCount = clients.filter((client) => client.status === "Prospect").length;
    const inactiveCount = clients.filter((client) => client.status === "Inactif").length;
    const revenue = clients.reduce((sum, client) => sum + (Number(client.revenue) || 0), 0);
    document.getElementById("stat-total").textContent = String(clients.length);
    document.getElementById("stat-active").textContent = String(activeCount);
    document.getElementById("stat-prospects").textContent = String(prospectCount);
    document.getElementById("stat-revenue").textContent = formatCurrency(revenue);
    document.getElementById("nav-count").textContent = String(clients.length);
    document.getElementById("count-all").textContent = String(clients.length);
    document.getElementById("count-active").textContent = String(activeCount);
    document.getElementById("count-prospect").textContent = String(prospectCount);
    document.getElementById("count-inactive").textContent = String(inactiveCount);
  }

  function render() {
    renderStats();
    renderRows();
  }

  function showToast(message) {
    clearTimeout(toastTimer);
    elements.toast.textContent = message;
    elements.toast.classList.add("is-visible");
    toastTimer = setTimeout(() => elements.toast.classList.remove("is-visible"), 3200);
  }

  function openModal(client) {
    lastFocusedElement = document.activeElement;
    elements.form.reset();
    document.getElementById("client-id").value = client ? client.id : "";
    document.getElementById("modal-title").textContent = client ? "Modifier le client" : "Ajouter un client";
    document.getElementById("save-client-button").textContent = client ? "Enregistrer les modifications" : "Enregistrer le client";
    elements.formError.hidden = true;
    elements.formError.textContent = "";
    document.getElementById("client-name").value = client ? client.name : "";
    document.getElementById("client-company").value = client ? client.company : "";
    document.getElementById("client-email").value = client ? client.email : "";
    document.getElementById("client-phone").value = client ? client.phone : "";
    document.getElementById("client-status").value = client ? client.status : "Actif";
    document.getElementById("client-revenue").value = client ? client.revenue : "";
    document.getElementById("client-contact").value = client ? client.lastContact : toLocalDateString(new Date());
    document.getElementById("client-notes").value = client ? client.notes : "";
    elements.modal.hidden = false;
    document.body.style.overflow = "hidden";
    document.getElementById("client-name").focus();
  }

  function closeModal() {
    elements.modal.hidden = true;
    document.body.style.overflow = "";
    if (lastFocusedElement) lastFocusedElement.focus();
  }

  function submitForm(event) {
    event.preventDefault();
    const formData = new FormData(elements.form);
    const id = String(formData.get("id") || "");
    const email = String(formData.get("email") || "").trim();
    const duplicate = clients.some((client) =>
      client.id !== id && String(client.email || "").toLocaleLowerCase("fr") === email.toLocaleLowerCase("fr")
    );
    if (duplicate) {
      elements.formError.textContent = "Cette adresse e-mail est déjà associée à un client.";
      elements.formError.hidden = false;
      document.getElementById("client-email").focus();
      return;
    }

    const client = {
      id: id || `c-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name: String(formData.get("name") || "").trim(),
      company: String(formData.get("company") || "").trim(),
      email,
      phone: String(formData.get("phone") || "").trim(),
      status: String(formData.get("status") || "Actif"),
      revenue: Math.max(0, Number(formData.get("revenue")) || 0),
      lastContact: String(formData.get("lastContact") || ""),
      notes: String(formData.get("notes") || "").trim()
    };
    const existingIndex = clients.findIndex((item) => item.id === id);
    if (existingIndex >= 0) {
      clients[existingIndex] = client;
    } else {
      clients.unshift(client);
    }
    saveClients();
    render();
    closeModal();
    showToast(existingIndex >= 0 ? "Les informations du client ont été mises à jour." : "Le client a bien été ajouté.");
  }

  function deleteClient(id) {
    const client = clients.find((item) => item.id === id);
    if (!client) return;
    if (!window.confirm(`Supprimer ${client.name} de votre liste de clients ?`)) return;
    clients = clients.filter((item) => item.id !== id);
    saveClients();
    render();
    showToast("Le client a été supprimé.");
  }

  function exportClients() {
    if (clients.length === 0) {
      showToast("Aucun client à exporter.");
      return;
    }
    const columns = ["Nom", "E-mail", "Téléphone", "Entreprise", "Statut", "Dernier contact", "Chiffre d'affaires (€)", "Notes"];
    const rows = clients.map((client) => [
      client.name, client.email, client.phone, client.company, client.status,
      client.lastContact, client.revenue, client.notes
    ]);
    const csv = [columns, ...rows].map((row) =>
      row.map((value) => `"${String(value ?? "").replace(/"/g, '""')}"`).join(";")
    ).join("\r\n");
    const blob = new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "mes-clients.csv";
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast(`${clients.length} client${clients.length > 1 ? "s" : ""} exporté${clients.length > 1 ? "s" : ""} au format CSV.`);
  }

  document.getElementById("today-label").textContent = new Intl.DateTimeFormat("fr-FR", {
    weekday: "long", day: "numeric", month: "long", year: "numeric"
  }).format(new Date());
  document.getElementById("current-year").textContent = String(new Date().getFullYear());

  document.getElementById("add-client-button").addEventListener("click", () => openModal(null));
  document.getElementById("empty-add-button").addEventListener("click", () => openModal(null));
  document.getElementById("close-modal").addEventListener("click", closeModal);
  document.getElementById("cancel-modal").addEventListener("click", closeModal);
  elements.modal.addEventListener("click", (event) => {
    if (event.target === elements.modal) closeModal();
  });
  elements.form.addEventListener("submit", submitForm);
  elements.search.addEventListener("input", renderRows);
  document.getElementById("export-button").addEventListener("click", exportClients);
  document.getElementById("sort-button").addEventListener("click", () => {
    sortAscending = !sortAscending;
    renderRows();
  });
  document.querySelectorAll(".filter-tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      activeFilter = tab.dataset.filter;
      document.querySelectorAll(".filter-tab").forEach((item) => {
        const selected = item === tab;
        item.classList.toggle("is-selected", selected);
        item.setAttribute("aria-selected", String(selected));
      });
      renderRows();
    });
  });
  elements.rows.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-action]");
    if (!button) return;
    const client = clients.find((item) => item.id === button.dataset.id);
    if (!client) return;
    if (button.dataset.action === "edit") openModal(client);
    if (button.dataset.action === "delete") deleteClient(client.id);
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !elements.modal.hidden) closeModal();
    if (event.key === "/" && elements.modal.hidden && !["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement.tagName)) {
      event.preventDefault();
      elements.search.focus();
    }
  });
  document.querySelectorAll(".nav-link").forEach((link) => {
    link.addEventListener("click", () => {
      document.querySelectorAll(".nav-link").forEach((item) => item.classList.toggle("is-active", item === link));
    });
  });
  document.querySelector(".notification-button").addEventListener("click", () => {
    showToast("Vous êtes à jour : aucune nouvelle notification.");
  });

  render();
})();