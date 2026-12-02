try {
  if (["dark", "tinted"].includes(localStorage.getItem("nazmin-theme")))
    document.documentElement.classList.add("tinted");
} catch {}
