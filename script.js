const STORAGE_KEY = "portfolioData";
const FIELD_IDS = [
    "name", "email", "phone", "education", "skills",
    "about", "project1", "project2", "linkedin", "github"
];

const form = document.getElementById("portfolioForm");
const formSection = form.closest("section");
const portfolioSection = document.getElementById("portfolio");
const saveButton = document.getElementById("saveButton");
const savedBanner = document.getElementById("savedBanner");
const viewSavedButton = document.getElementById("viewSavedButton");
const startNewButton = document.getElementById("startNewButton");

const photoInput = document.getElementById("photoInput");
const photoPreview = document.getElementById("photoPreview");
const photoMessage = document.getElementById("photoMessage");
const removePhoto = document.getElementById("removePhoto");
const PHOTO_HINT = "JPG, PNG or WebP, up to 5 MB. It is cropped to a square.";
const PHOTO_SIZE = 400;       // saved photo is 400 x 400 pixels
const PHOTO_MAX_BYTES = 5 * 1024 * 1024;

// The chosen photo, stored as a small image string
let photoData = "";

// ---------- Helpers ----------

function readForm() {
    const data = {};
    FIELD_IDS.forEach(function (id) {
        data[id] = document.getElementById(id).value.trim();
    });
    data.photo = photoData;
    return data;
}

function fillForm(data) {
    FIELD_IDS.forEach(function (id) {
        document.getElementById(id).value = data[id] || "";
    });
    setPhoto(data.photo || "");
}

// ---------- Photo upload ----------

function setPhoto(dataUrl) {
    photoData = dataUrl;
    photoPreview.textContent = "";
    if (dataUrl) {
        const img = document.createElement("img");
        img.src = dataUrl;
        img.alt = "Profile photo preview";
        photoPreview.appendChild(img);
    } else {
        photoPreview.textContent = "Photo";
    }
    toggle(removePhoto, dataUrl !== "");
}

function showPhotoMessage(text, isError) {
    photoMessage.textContent = text;
    photoMessage.classList.toggle("photo-error", isError);
}

// Crop to a centred square and shrink, so it fits in browser storage
function resizeImage(file, callback) {
    const reader = new FileReader();
    reader.onerror = function () { callback(""); };
    reader.onload = function () {
        const img = new Image();
        img.onerror = function () { callback(""); };
        img.onload = function () {
            const side = Math.min(img.width, img.height);
            const canvas = document.createElement("canvas");
            canvas.width = PHOTO_SIZE;
            canvas.height = PHOTO_SIZE;
            const ctx = canvas.getContext("2d");
            ctx.fillStyle = "#ffffff";
            ctx.fillRect(0, 0, PHOTO_SIZE, PHOTO_SIZE);
            ctx.drawImage(
                img,
                (img.width - side) / 2, (img.height - side) / 2, side, side,
                0, 0, PHOTO_SIZE, PHOTO_SIZE
            );
            callback(canvas.toDataURL("image/jpeg", 0.85));
        };
        img.src = reader.result;
    };
    reader.readAsDataURL(file);
}

photoInput.addEventListener("change", function () {
    const file = photoInput.files[0];
    if (!file) {
        return;
    }
    if (!file.type.startsWith("image/")) {
        showPhotoMessage("Please choose an image file (JPG, PNG or WebP).", true);
    } else if (file.size > PHOTO_MAX_BYTES) {
        showPhotoMessage("That image is over 5 MB. Please choose a smaller one.", true);
    } else {
        resizeImage(file, function (dataUrl) {
            if (dataUrl) {
                setPhoto(dataUrl);
                showPhotoMessage(PHOTO_HINT, false);
            } else {
                showPhotoMessage("That image could not be read. Try a different one.", true);
            }
        });
    }
    photoInput.value = "";
});

removePhoto.addEventListener("click", function () {
    setPhoto("");
    showPhotoMessage(PHOTO_HINT, false);
});

// Clearing the form for a new portfolio also clears the photo
form.addEventListener("reset", function () {
    setPhoto("");
    showPhotoMessage(PHOTO_HINT, false);
});

// Show or hide an element
function toggle(element, visible) {
    element.style.display = visible ? "" : "none";
}

// Only allow http and https links
function safeUrl(value) {
    try {
        const url = new URL(value);
        return url.protocol === "http:" || url.protocol === "https:" ? url.href : "";
    } catch (error) {
        return "";
    }
}

// Get the saved portfolio, or null if there is none
function getSaved() {
    try {
        const saved = localStorage.getItem(STORAGE_KEY);
        const data = saved ? JSON.parse(saved) : null;
        return data && data.name ? data : null;
    } catch (error) {
        return null;
    }
}

// Show the "you have a saved portfolio" banner on the form
function updateBanner() {
    const saved = getSaved();
    if (saved) {
        document.getElementById("savedName").textContent = saved.name;
    }
    toggle(savedBanner, saved !== null);
}

// Clear the form and go to it, ready for a new portfolio
function startNew() {
    form.reset();
    toggle(portfolioSection, false);
    toggle(formSection, true);
    updateBanner();
    window.scrollTo({ top: 0 });
    document.getElementById("name").focus();
}

// ---------- Show the portfolio ----------

function renderPortfolio(data) {
    // Name, and photo or initials
    document.getElementById("showName").textContent = data.name;
    const avatar = document.getElementById("showInitials");
    avatar.textContent = "";
    if (data.photo) {
        const photo = document.createElement("img");
        photo.src = data.photo;
        photo.alt = "Photo of " + data.name;
        avatar.appendChild(photo);
    } else {
        avatar.textContent = data.name
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map(function (word) { return word[0].toUpperCase(); })
        .join("");
    }

    // About
    const about = document.getElementById("showAbout");
    about.textContent = data.about;
    toggle(about.parentElement, data.about !== "");

    // Education
    const education = document.getElementById("showEducation");
    education.textContent = data.education;
    toggle(education.parentElement, data.education !== "");

    // Skills, shown as chips
    const skills = document.getElementById("showSkills");
    skills.textContent = "";
    const skillList = data.skills
        .split(",")
        .map(function (skill) { return skill.trim(); })
        .filter(Boolean);
    skillList.forEach(function (skill) {
        const chip = document.createElement("span");
        chip.className = "skill-chip";
        chip.textContent = skill;
        skills.appendChild(chip);
    });
    toggle(skills.parentElement, skillList.length > 0);

    // Projects
    const project1 = document.getElementById("showProject1");
    const project2 = document.getElementById("showProject2");
    project1.textContent = data.project1;
    project2.textContent = data.project2;
    toggle(project1, data.project1 !== "");
    toggle(project2, data.project2 !== "");
    toggle(project1.parentElement, data.project1 !== "" || data.project2 !== "");

    // Contact: email (as a mailto link)
    const email = document.getElementById("showEmail");
    email.textContent = "Email: ";
    const emailLink = document.createElement("a");
    emailLink.href = "mailto:" + data.email;
    emailLink.textContent = data.email;
    email.appendChild(emailLink);

    // Contact: phone
    const phone = document.getElementById("showPhone");
    phone.textContent = data.phone ? "Phone: " + data.phone : "";
    toggle(phone, data.phone !== "");

    // Contact: LinkedIn
    const linkedin = document.getElementById("showLinkedin");
    const linkedinUrl = safeUrl(data.linkedin);
    if (linkedinUrl) {
        linkedin.href = linkedinUrl;
        linkedin.rel = "noopener noreferrer";
    } else {
        linkedin.removeAttribute("href");
    }
    toggle(linkedin, linkedinUrl !== "");

    // Contact: GitHub
    const github = document.getElementById("showGithub");
    const githubUrl = safeUrl(data.github);
    if (githubUrl) {
        github.href = githubUrl;
        github.rel = "noopener noreferrer";
    } else {
        github.removeAttribute("href");
    }
    toggle(github, githubUrl !== "");
    toggle(linkedin.parentElement, linkedinUrl !== "" || githubUrl !== "");

    // Swap the form for the portfolio
    toggle(formSection, false);
    toggle(portfolioSection, true);
    window.scrollTo({ top: 0 });
}

// ---------- Buttons ----------

// Add a button to go back and edit
const editButton = document.createElement("button");
editButton.type = "button";
editButton.id = "editButton";
editButton.className = "secondary-button";
editButton.textContent = "Edit details";

const buttonRow = document.createElement("div");
buttonRow.className = "button-row";
saveButton.parentNode.insertBefore(buttonRow, saveButton);
buttonRow.appendChild(saveButton);
buttonRow.appendChild(editButton);

// Add a button to start a new portfolio
const newButton = document.createElement("button");
newButton.type = "button";
newButton.id = "newButton";
newButton.className = "secondary-button";
newButton.textContent = "New portfolio";
buttonRow.appendChild(newButton);

newButton.addEventListener("click", startNew);
startNewButton.addEventListener("click", startNew);

viewSavedButton.addEventListener("click", function () {
    const saved = getSaved();
    if (saved) {
        fillForm(saved);
        renderPortfolio(saved);
    }
});

editButton.addEventListener("click", function () {
    toggle(portfolioSection, false);
    toggle(formSection, true);
    window.scrollTo({ top: 0 });
});

form.addEventListener("submit", function (event) {
    event.preventDefault();
    renderPortfolio(readForm());
});

saveButton.addEventListener("click", function () {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(readForm()));
        saveButton.textContent = "Saved";
        updateBanner();
    } catch (error) {
        saveButton.textContent = "Could not save";
    }
    setTimeout(function () {
        saveButton.textContent = "Save Portfolio";
    }, 1500);
});

// ---------- On page load ----------

// Show the form, with a banner if a portfolio was saved earlier
updateBanner();