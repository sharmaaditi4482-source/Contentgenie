// ⚠️ Change this to your Render URL after deployment!
// Local: "http://localhost:3000"
// After deploy: "https://your-app-name.onrender.com"
const BACKEND_URL = "http://localhost:3000";

// State variables — track what user has selected
let currentTab = "image";
let selectedPlatform = "Instagram";
let selectedTone = "Funny";
let uploadedImageBase64 = null;
let uploadedImageMimeType = null;

// Switch between Image tab and Text tab
function switchTab(tab) {
    currentTab = tab;
    document.getElementById("imageTab").classList.toggle("hidden", tab !== "image");
    document.getElementById("textTab").classList.toggle("hidden", tab !== "text");
    document.getElementById("btnImage").classList.toggle("active", tab === "image");
    document.getElementById("btnText").classList.toggle("active", tab === "text");
}

// Handle Platform / Tone button clicks
function selectOption(groupName, clickedBtn) {
    const groupId = groupName === "platform" ? "platformGroup" : "toneGroup";
    document.querySelectorAll(`#${groupId} .option-btn`).forEach(btn => btn.classList.remove("active"));
    clickedBtn.classList.add("active");
    if (groupName === "platform") selectedPlatform = clickedBtn.getAttribute("data-value");
    else selectedTone = clickedBtn.getAttribute("data-value");
}

// Handle image file selection
function handleImageUpload(event) {
    const file = event.target.files[0];
    if (!file) return;

    uploadedImageMimeType = file.type;

    // FileReader converts image file → base64 text
    const reader = new FileReader();
    reader.onload = function (e) {
        // Split "data:image/jpeg;base64,XXXX" → take only "XXXX" part
        uploadedImageBase64 = e.target.result.split(",")[1];

        // Show preview
        const preview = document.getElementById("imagePreview");
        preview.src = e.target.result;
        preview.classList.remove("hidden");
        document.getElementById("uploadPlaceholder").classList.add("hidden");
        document.getElementById("removeImageBtn").classList.remove("hidden");
    };
    reader.readAsDataURL(file);
}

// Remove selected image
function removeImage() {
    uploadedImageBase64 = null;
    uploadedImageMimeType = null;
    document.getElementById("imageInput").value = "";
    document.getElementById("imagePreview").classList.add("hidden");
    document.getElementById("uploadPlaceholder").classList.remove("hidden");
    document.getElementById("removeImageBtn").classList.add("hidden");
}

// MAIN FUNCTION — Send request to backend and get caption
async function generateCaption() {
    const topic = document.getElementById("topicInput").value.trim();

    // Validate inputs
    if (currentTab === "image" && !uploadedImageBase64) {
        showError("Please upload an image first! 🖼️"); return;
    }
    if (currentTab === "text" && !topic) {
        showError("Please type a topic first! ✍️"); return;
    }

    setLoadingState(true);
    hideError();
    hideOutput();

    // Build the data object to send to backend
    const payload = {
        platform: selectedPlatform,
        tone: selectedTone,
        topic: currentTab === "text" ? topic : null,
        imageBase64: currentTab === "image" ? uploadedImageBase64 : null,
        imageMimeType: currentTab === "image" ? uploadedImageMimeType : null,
    };

    try {
        // fetch() sends HTTP request to our backend
        const response = await fetch(`${BACKEND_URL}/api/generate`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload), // Convert JS object → JSON string
        });

        const data = await response.json(); // Parse JSON response

        if (!response.ok) throw new Error(data.error || "Something went wrong.");

        showOutput(data.caption); // 🎉 Show the result!

    } catch (error) {
        console.error("Error:", error);
        if (error.message.includes("Failed to fetch")) {
            showError("Can't connect to backend. Is node server.js running? 🔌");
        } else {
            showError(error.message);
        }
    } finally {
        setLoadingState(false); // Always hide loader, re-enable button
    }
}

// Copy caption to clipboard
async function copyCaption() {
    const caption = document.getElementById("captionOutput").textContent;
    const copyBtn = document.getElementById("copyBtn");
    try {
        await navigator.clipboard.writeText(caption);
        copyBtn.textContent = "✅ Copied!";
        copyBtn.classList.add("copied");
        setTimeout(() => {
            copyBtn.textContent = "📋 Copy to Clipboard";
            copyBtn.classList.remove("copied");
        }, 2000);
    } catch {
        alert("Copy failed. Please select text manually.");
    }
}

// --- UI Helper Functions ---

function setLoadingState(isLoading) {
    document.getElementById("loader").classList.toggle("hidden", !isLoading);
    const btn = document.getElementById("generateBtn");
    btn.disabled = isLoading;
    btn.textContent = isLoading ? "Generating..." : "✨ Generate Caption";
}

function showOutput(caption) {
    document.getElementById("captionOutput").textContent = caption;
    const section = document.getElementById("outputSection");
    section.classList.remove("hidden");
    section.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

function hideOutput() { document.getElementById("outputSection").classList.add("hidden"); }

function showError(msg) {
    document.getElementById("errorText").textContent = msg;
    document.getElementById("errorBox").classList.remove("hidden");
}

function hideError() { document.getElementById("errorBox").classList.add("hidden"); }