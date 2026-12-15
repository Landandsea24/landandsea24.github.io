"use strict";

const PLACEHOLDER_IMAGE = "assets/project-placeholder.svg";
const CATEGORIES = [
  "All",
  "Robotics & Research",
  "Competitions & Leadership",
  "Industry & Design"
];
const REQUIRED_FIELDS = [
  "id", "title", "role", "organization", "date", "category", "summary",
  "metrics", "overview", "engineering", "results", "skills", "thumbnail",
  "heroImage", "gallery"
];

const projectGrid = document.querySelector("#project-grid");
const projectStatus = document.querySelector("#project-status");
const projectDialog = document.querySelector("#project-dialog");
const projectDetail = document.querySelector("#project-detail");
const detailNumber = document.querySelector("#detail-number");
const previousButton = document.querySelector("#previous-project");
const nextButton = document.querySelector("#next-project");
const menuToggle = document.querySelector(".menu-toggle");
const navLinks = document.querySelector("#nav-links");
let projects = [];
let activeFilter = "All";
let activeProjectId = null;
let dialogOpener = null;
let handlingHistoryNavigation = false;

function element(tagName, className, text) {
  const node = document.createElement(tagName);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function isNonEmptyString(value) {
  return typeof value === "string" && value.trim().length > 0;
}

function validateProjects(data) {
  if (!Array.isArray(data)) throw new Error("The project archive must be a JSON array.");
  const ids = new Set();
  data.forEach((project, index) => {
    if (!project || typeof project !== "object" || REQUIRED_FIELDS.some((field) => !(field in project))) {
      throw new Error(`Project ${index + 1} is missing one or more required fields.`);
    }
    if (!isNonEmptyString(project.id) || ids.has(project.id)) {
      throw new Error(`Project ${index + 1} has a missing or duplicate id.`);
    }
    ids.add(project.id);
    ["title", "role", "organization", "date", "category", "summary", "overview", "results", "thumbnail"].forEach((field) => {
      if (!isNonEmptyString(project[field])) throw new Error(`Project "${project.id}" has an invalid ${field}.`);
    });
    if (project.thumbnailFit !== undefined && !["cover", "contain"].includes(project.thumbnailFit)) {
      throw new Error(`Project "${project.id}" has an invalid thumbnail fit.`);
    }
    if (project.thumbnailPosition !== undefined && !isNonEmptyString(project.thumbnailPosition)) {
      throw new Error(`Project "${project.id}" has an invalid thumbnail position.`);
    }
    if (!CATEGORIES.includes(project.category) || project.category === "All") {
      throw new Error(`Project "${project.id}" has an unsupported category.`);
    }
    if (!Array.isArray(project.metrics) || !Array.isArray(project.engineering) || !Array.isArray(project.skills) || !Array.isArray(project.gallery)) {
      throw new Error(`Project "${project.id}" has an invalid list field.`);
    }
    if (!project.metrics.length || project.metrics.some((metric) => !isNonEmptyString(metric.label) || !isNonEmptyString(metric.value))) {
      throw new Error(`Project "${project.id}" must have labeled metrics.`);
    }
    if (!project.engineering.length || project.engineering.some((item) => !isNonEmptyString(item))) {
      throw new Error(`Project "${project.id}" must have engineering details.`);
    }
    if (!project.skills.length || project.skills.some((skill) => !isNonEmptyString(skill))) {
      throw new Error(`Project "${project.id}" must have skills.`);
    }
    if (!project.heroImage || !["src", "alt", "caption"].every((key) => isNonEmptyString(project.heroImage[key])) || (project.heroImage.fit !== undefined && !["cover", "contain"].includes(project.heroImage.fit))) {
      throw new Error(`Project "${project.id}" has an invalid hero image.`);
    }
    if (!project.gallery.length || project.gallery.some((image) => !image || !["src", "alt", "caption"].every((key) => isNonEmptyString(image[key])) || (image.fit !== undefined && !["cover", "contain"].includes(image.fit)))) {
      throw new Error(`Project "${project.id}" has an invalid gallery.`);
    }
    if (project.links !== undefined && (
      !Array.isArray(project.links)
      || project.links.some((link) => !link || !isNonEmptyString(link.label) || !isNonEmptyString(link.url) || !/^https:\/\/[^\s/]+(?:\/|$)/.test(link.url))
    )) {
      throw new Error(`Project "${project.id}" has invalid supporting links.`);
    }
  });
}

function updateFilterCounts() {
  CATEGORIES.forEach((category) => {
    const count = category === "All"
      ? projects.length
      : projects.filter((project) => project.category === category).length;
    const target = document.querySelector(`[data-filter-count="${category}"]`);
    if (target) target.textContent = String(count).padStart(2, "0");
  });
}

function renderMetricPill(metric) {
  const pill = element("span", "metric-pill");
  pill.append(element("strong", "", metric.value), document.createTextNode(metric.label));
  return pill;
}

function renderCard(project, index) {
  const article = element("article", "project-card");
  const openButton = element("button", "card-open");
  openButton.type = "button";
  openButton.setAttribute("aria-label", `View project: ${project.title}`);
  openButton.addEventListener("click", () => openProject(project.id, openButton));

  const imageWrap = element("div", "card-image-wrap");
  const image = element("img", "card-image");
  image.src = project.thumbnail;
  image.alt = `Photo of ${project.title}.`;
  image.style.objectFit = project.thumbnailFit || "cover";
  image.style.objectPosition = project.thumbnailPosition || "center";
  image.loading = "lazy";
  image.decoding = "async";
  const date = element("span", "project-date", project.date.toUpperCase());
  imageWrap.append(image, date);

  const body = element("div", "card-body");
  body.append(
    element("p", "project-category", project.category),
    element("h3", "card-title", project.title),
    element("p", "card-role", `${project.role} · ${project.organization}`),
    element("p", "card-summary", project.summary)
  );
  const pills = element("div", "card-pills");
  project.metrics.slice(0, 3).forEach((metric) => pills.append(renderMetricPill(metric)));
  const action = element("span", "card-action");
  action.append(element("span", "", "View Project"), element("span", "", "→"));
  openButton.append(action);
  body.append(pills, openButton);
  article.append(imageWrap, body);
  article.dataset.projectId = project.id;
  article.dataset.order = String(index);
  return article;
}

function renderProjects() {
  const visible = projects.filter((project) => activeFilter === "All" || project.category === activeFilter);
  projectGrid.replaceChildren(...visible.map((project) => renderCard(project, projects.indexOf(project))));
  projectStatus.textContent = `${String(visible.length).padStart(2, "0")} PROJECTS`;
}

function addDetailMetric(metric) {
  const item = element("div", "detail-metric");
  item.append(element("span", "metric-value", metric.value), element("span", "metric-label", metric.label));
  return item;
}

function addSection(parent, title, content) {
  const section = element("section", "detail-section");
  section.append(element("h3", "", title));
  section.append(content);
  parent.append(section);
}

function addSupportingLinks(parent, links) {
  const section = element("section", "detail-section detail-links");
  section.append(element("h3", "", "Project Links"));
  const linkList = element("div", "project-links");
  links.forEach(({ label, url }) => {
    const link = element("a", "project-link");
    link.href = url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.append(element("span", "", label));
    const indicator = element("span", "", "↗");
    indicator.setAttribute("aria-hidden", "true");
    link.append(indicator);
    linkList.append(link);
  });
  section.append(linkList);
  parent.append(section);
}

function renderProjectDetail(project, index) {
  projectDetail.replaceChildren();
  detailNumber.textContent = `${String(index + 1).padStart(2, "0")} / ${String(projects.length).padStart(2, "0")}`;

  const header = element("header", "detail-header");
  header.append(element("p", "project-category", project.category));
  const titleGroup = element("div");
  const title = element("h2", "detail-title", project.title);
  title.id = "detail-title";
  titleGroup.append(title);
  const metadata = element("p", "detail-meta");
  metadata.append(element("span", "", project.role), element("span", "", project.organization));
  titleGroup.append(metadata);
  header.append(titleGroup, element("p", "detail-date", project.date.toUpperCase()));

  const metrics = element("div", "detail-metrics");
  project.metrics.slice(0, 4).forEach((metric) => metrics.append(addDetailMetric(metric)));

  const hero = element("figure", "detail-hero");
  const heroImage = element("img");
  heroImage.src = project.heroImage.src;
  heroImage.alt = project.heroImage.alt;
  if (project.heroImage.fit === "contain") heroImage.classList.add("image-contain");
  heroImage.loading = "lazy";
  hero.append(heroImage, element("figcaption", "", project.heroImage.caption));

  const sections = element("div", "detail-sections");
  addSection(sections, "Overview", element("p", "", project.overview));
  const engineering = element("ul");
  project.engineering.forEach((item) => engineering.append(element("li", "", item)));
  addSection(sections, "Engineering & Execution", engineering);
  addSection(sections, "Results & Impact", element("p", "", project.results));
  const tools = element("section", "detail-section detail-tools");
  tools.append(element("h3", "", "Tools & Skills"));
  const skillList = element("div", "detail-skills");
  project.skills.forEach((skill) => skillList.append(element("span", "skill-tag", skill)));
  tools.append(skillList);
  sections.append(tools);
  if (project.links?.length) addSupportingLinks(sections, project.links);

  const gallerySection = element("section", "detail-section detail-gallery");
  gallerySection.append(element("h3", "", "Media Gallery"));
  const gallery = element("div", "gallery-grid");
  project.gallery.forEach((item) => {
    const figure = element("figure", "gallery-item");
    const image = element("img");
    image.src = item.src;
    image.alt = item.alt;
    if (item.fit === "contain") image.classList.add("image-contain");
    image.loading = "lazy";
    figure.append(image, element("figcaption", "", item.caption));
    gallery.append(figure);
  });
  gallerySection.append(gallery);
  sections.append(gallerySection);

  projectDetail.append(header, metrics, hero, sections);
  previousButton.disabled = index === 0;
  nextButton.disabled = index === projects.length - 1;
}

function projectIdFromHash() {
  const match = window.location.hash.match(/^#project-(.+)$/);
  return match ? match[1] : null;
}

function openProject(id, opener, updateHistory = true) {
  const index = projects.findIndex((project) => project.id === id);
  if (index < 0) return;
  activeProjectId = id;
  if (opener) dialogOpener = opener;
  if (updateHistory && projectIdFromHash() !== id) {
    window.history.pushState({ projectId: id }, "", `#project-${id}`);
  }
  renderProjectDetail(projects[index], index);
  if (!projectDialog.open) projectDialog.showModal();
  document.body.classList.add("dialog-open");
}

function closeProject() {
  if (projectDialog.open) projectDialog.close();
}

function navigateProject(direction) {
  const index = projects.findIndex((project) => project.id === activeProjectId);
  const nextProject = projects[index + direction];
  if (!nextProject) return;
  window.history.replaceState({ projectId: nextProject.id }, "", `#project-${nextProject.id}`);
  openProject(nextProject.id, null, false);
}

function syncProjectFromHash() {
  const id = projectIdFromHash();
  if (id && projects.some((project) => project.id === id)) {
    openProject(id, null, false);
  } else {
    closeProject();
  }
}

function setProjectLoadError(error) {
  console.error("Unable to load the project archive:", error);
  projectGrid.replaceChildren();
  projectStatus.className = "project-status notice notice-error";
  projectStatus.textContent = "The project archive could not be loaded. Please try again later, or check that projects.json is available beside this page.";
}

async function loadProjects() {
  try {
    const response = await fetch("projects.json", { cache: "no-cache" });
    if (!response.ok) throw new Error(`projects.json returned HTTP ${response.status}.`);
    const data = await response.json();
    validateProjects(data);
    projects = data;
    updateFilterCounts();
    renderProjects();
    syncProjectFromHash();
  } catch (error) {
    setProjectLoadError(error);
  }
}

document.querySelectorAll(".filter-button").forEach((button) => {
  button.addEventListener("click", () => {
    activeFilter = button.dataset.filter;
    document.querySelectorAll(".filter-button").forEach((filterButton) => {
      const selected = filterButton === button;
      filterButton.classList.toggle("is-active", selected);
      filterButton.setAttribute("aria-pressed", String(selected));
    });
    renderProjects();
  });
});

document.querySelector(".dialog-close").addEventListener("click", closeProject);
previousButton.addEventListener("click", () => navigateProject(-1));
nextButton.addEventListener("click", () => navigateProject(1));
projectDialog.addEventListener("click", (event) => {
  if (event.target === projectDialog) closeProject();
});
projectDialog.addEventListener("cancel", () => {
  handlingHistoryNavigation = false;
});
projectDialog.addEventListener("close", () => {
  document.body.classList.remove("dialog-open");
  if (!handlingHistoryNavigation && projectIdFromHash()) {
    window.history.replaceState(null, "", `${window.location.pathname}${window.location.search}`);
  }
  handlingHistoryNavigation = false;
  activeProjectId = null;
  if (dialogOpener && dialogOpener.isConnected) dialogOpener.focus();
  dialogOpener = null;
});
window.addEventListener("popstate", () => {
  const projectId = projectIdFromHash();
  if (projectDialog.open && !(projectId && projects.some((project) => project.id === projectId))) {
    handlingHistoryNavigation = true;
    closeProject();
    return;
  }
  handlingHistoryNavigation = false;
  syncProjectFromHash();
});
window.addEventListener("hashchange", syncProjectFromHash);

menuToggle.addEventListener("click", () => {
  const expanded = menuToggle.getAttribute("aria-expanded") === "true";
  menuToggle.setAttribute("aria-expanded", String(!expanded));
  navLinks.classList.toggle("is-open", !expanded);
});
navLinks.addEventListener("click", (event) => {
  if (event.target.closest("a")) {
    menuToggle.setAttribute("aria-expanded", "false");
    navLinks.classList.remove("is-open");
  }
});

document.querySelector("#current-year").textContent = String(new Date().getFullYear());
loadProjects();
