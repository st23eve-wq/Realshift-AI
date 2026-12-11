(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const config = window.REALSHIFT_CONFIG || {};
  let supabaseClient = null;
  let cameraStream = null;
  let currentUser = null;

  const modal = $("authModal");
  const appShell = $("appShell");
  const toast = $("toast");

  function notify(message) {
    toast.textContent = message;
    toast.classList.add("show");
    window.setTimeout(() => toast.classList.remove("show"), 3200);
  }

  function setMessage(message, isError = false) {
    const el = $("authMessage");
    el.textContent = message;
    el.style.color = isError ? "#ff9ba7" : "#8ce5c5";
  }

  function showAuth(mode = "signup") {
    if (!modal) return;
    modal.hidden = false;
    document.body.classList.add("modal-open");
    setAuthMode(mode);
    setMessage("");
  }

  function closeAuth() {
    modal.hidden = true;
    document.body.classList.remove("modal-open");
  }

  function setAuthMode(mode) {
    const signup = mode === "signup";
    $("signupForm").hidden = !signup;
    $("loginForm").hidden = signup;
    $("signupTab").classList.toggle("active", signup);
    $("loginTab").classList.toggle("active", !signup);
    $("authTitle").textContent = signup ? "Create your account" : "Welcome back";
    $("authMessage").textContent = "";
  }

  function openApp(user) {
    currentUser = user;
    closeAuth();
    appShell.hidden = false;
    document.querySelector("main").hidden = true;
    document.querySelector(".topbar").hidden = true;
    document.querySelector(".footer").hidden = true;
    const name = user.user_metadata?.display_name || user.email?.split("@")[0] || "Member";
    $("sidebarName").textContent = name;
    $("sidebarEmail").textContent = user.email || "";
    $("userAvatar").textContent = name.charAt(0).toUpperCase();
    $("profileName").textContent = name;
    $("profileEmail").textContent = user.email || "—";
    showView("overview");
  }

  function closeApp() {
    appShell.hidden = true;
    document.querySelector("main").hidden = false;
    document.querySelector(".topbar").hidden = false;
    document.querySelector(".footer").hidden = false;
    currentUser = null;
  }

  function showView(view) {
    ["overview", "studio", "account"].forEach((name) => {
      $(name + "View").hidden = name !== view;
    });
    document.querySelectorAll(".side-link[data-view]").forEach((button) => {
      button.classList.toggle("active", button.dataset.view === view);
    });
    $("viewTitle").textContent = view.charAt(0).toUpperCase() + view.slice(1);
  }

  async function startCamera() {
    if (!navigator.mediaDevices?.getUserMedia) {
      $("cameraMessage").textContent = "Camera access requires a supported browser and secure HTTPS page.";
      return;
    }
    try {
      cameraStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      $("cameraVideo").srcObject = cameraStream;
      $("cameraVideo").classList.add("active");
      $("cameraPlaceholder").hidden = true;
      $("startCamera").disabled = true;
      $("stopCamera").disabled = false;
      $("cameraState").textContent = "Camera running";
      $("cameraMessage").textContent = "Camera preview is active on this device.";
    } catch (error) {
      $("cameraMessage").textContent = error.name === "NotAllowedError"
        ? "Camera permission was denied. Allow camera access in your browser settings and try again."
        : "Could not start camera: " + error.message;
    }
  }

  function stopCamera() {
    if (cameraStream) cameraStream.getTracks().forEach((track) => track.stop());
    cameraStream = null;
    $("cameraVideo").srcObject = null;
    $("cameraVideo").classList.remove("active");
    $("cameraPlaceholder").hidden = false;
    $("startCamera").disabled = false;
    $("stopCamera").disabled = true;
    $("cameraState").textContent = "Camera stopped";
    $("cameraMessage").textContent = "Camera stopped.";
  }

  async function init() {
    if (!window.supabase || !config.supabaseUrl ||
        !config.supabasePublishableKey ||
        config.supabasePublishableKey.includes("REPLACE_WITH")) {
      console.warn("Supabase configuration is incomplete. Add the publishable key in config.js.");
      document.querySelectorAll("[data-open-auth]").forEach((button) => {
        button.addEventListener("click", () => showAuth(button.dataset.openAuth));
      });
      $("authMessage").textContent = "Account service is not configured yet. Please complete config.js first.";
      return;
    }

    supabaseClient = window.supabase.createClient(config.supabaseUrl, config.supabasePublishableKey);

    document.querySelectorAll("[data-open-auth]").forEach((button) => {
      button.addEventListener("click", () => showAuth(button.dataset.openAuth));
    });
    $("signupTab").addEventListener("click", () => setAuthMode("signup"));
    $("loginTab").addEventListener("click", () => setAuthMode("login"));
    $("closeAuth").addEventListener("click", closeAuth);
    modal.addEventListener("click", (event) => { if (event.target === modal) closeAuth(); });

    $("signupForm").addEventListener("submit", async (event) => {
      event.preventDefault();
      if (!$("consentCheck").checked) return setMessage("Please confirm the responsible-use agreement.", true);
      const email = $("signupEmail").value.trim();
      const password = $("signupPassword").value;
      const displayName = $("signupName").value.trim();
      setMessage("Creating your account…");
      const { data, error } = await supabaseClient.auth.signUp({
        email, password,
        options: {
          data: { display_name: displayName },
          emailRedirectTo: window.location.origin + window.location.pathname
        }
      });
      if (error) return setMessage(error.message, true);
      if (data.session) {
        openApp(data.user);
      } else {
        setMessage("Account created. Check your email for the verification link, then return here to log in.");
      }
    });

    $("loginForm").addEventListener("submit", async (event) => {
      event.preventDefault();
      setMessage("Signing you in…");
      const { data, error } = await supabaseClient.auth.signInWithPassword({
        email: $("loginEmail").value.trim(),
        password: $("loginPassword").value
      });
      if (error) return setMessage(error.message, true);
      openApp(data.user);
    });

    $("forgotPassword").addEventListener("click", async () => {
      const email = $("loginEmail").value.trim();
      if (!email) return setMessage("Enter your email address first.", true);
      const { error } = await supabaseClient.auth.resetPasswordForEmail(email, {
        redirectTo: window.location.origin + window.location.pathname
      });
      setMessage(error ? error.message : "If the account exists, a password reset email has been sent.", !!error);
    });

    $("signOut").addEventListener("click", signOut);
    $("accountSignOut").addEventListener("click", signOut);
    async function signOut() {
      stopCamera();
      const { error } = await supabaseClient.auth.signOut();
      if (error) return notify(error.message);
      closeApp();
      notify("You have signed out.");
    }

    document.querySelectorAll("[data-view]").forEach((button) => {
      button.addEventListener("click", () => showView(button.dataset.view));
    });
    document.querySelectorAll("[data-go-view]").forEach((button) => {
      button.addEventListener("click", () => showView(button.dataset.goView));
    });
    $("startCamera").addEventListener("click", startCamera);
    $("stopCamera").addEventListener("click", stopCamera);

    const { data: { session } } = await supabaseClient.auth.getSession();
    if (session?.user) openApp(session.user);
    supabaseClient.auth.onAuthStateChange((_event, sessionNow) => {
      if (sessionNow?.user) openApp(sessionNow.user);
    });
  }

  document.addEventListener("DOMContentLoaded", init);
  window.addEventListener("beforeunload", () => {
    if (cameraStream) cameraStream.getTracks().forEach((track) => track.stop());
  });
})();
