/* =========================================================
   Studio Mel · envoi des formulaires (Firebase + EmailJS)
   Repris tel quel de la V1 : mêmes collections (« devis », « creneaux »),
   mêmes champs, donc l'espace admin continue de fonctionner sans changement.
   Firebase et EmailJS ne se chargent que lorsqu'on commence à remplir un formulaire.
   ========================================================= */
// Firebase et EmailJS ne se chargent que quand quelqu'un commence à remplir un formulaire : le site s'ouvre plus vite.
const FB = "https://www.gstatic.com/firebasejs/13.1.0/";
let ready = null, mail = null;
const envoiMail = async (...a) => { const m = await mail; if (!m) throw new Error("EmailJS indisponible"); return m.send(...a); };
function loadScript(src){ return new Promise((ok, ko) => { const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = ko; document.head.appendChild(s); }); }
export function load(){
  if (!ready) ready = (async () => {
    // EmailJS se charge à part : s'il est bloqué (bloqueur de pub, réseau), la demande est quand même enregistrée dans l'ERP
    mail = loadScript("https://cdn.jsdelivr.net/npm/@emailjs/browser@4.4.1/dist/email.min.js")
      .then(() => { window.emailjs.init({ publicKey: "53BDiH6RSJl99cF65" }); return window.emailjs; })
      .catch(() => null);
    const [{ initializeApp }, fs] = await Promise.all([import(FB + "firebase-app.js"), import(FB + "firebase-firestore.js")]);
    const app = initializeApp({
      apiKey: "AIzaSyA42dvTyNYoQCliUXqF3ie_5SxWI95xxoY",
      authDomain: "studio-mel-2f2cc.firebaseapp.com",
      projectId: "studio-mel-2f2cc",
      storageBucket: "studio-mel-2f2cc.firebasestorage.app",
      messagingSenderId: "604457816435",
      appId: "1:604457816435:web:cfa47da9d5b08caa6bf506"
    });
    return { db: fs.getFirestore(app), fs };
  })();
  return ready;
}
document.addEventListener("focusin", e => { if (e.target.closest("form")) load().catch(() => { ready = null; }); });

// Créneaux déjà réservés : on les retire du choix
export async function chargerCreneaux(){
  try {
    const { db, fs } = await load();
    const snap = await fs.getDocs(fs.collection(db, "creneaux"));
    window.creneauxPris = new Set(snap.docs.map(d => d.id));
    window.creneauxOK = true;
    document.dispatchEvent(new Event("creneaux"));
  } catch (err) { console.error(err); }
}

// Anti-spam : un robot remplit le champ invisible « hp_champ », ou envoie le formulaire
// moins de 3 secondes après l'ouverture de la page. On fait semblant d'accepter, sans rien envoyer.
export function robot(form){
  const hp = form.querySelector('[name="hp_champ"]');
  return !!(hp && hp.value);   // seul le champ invisible (que seuls les robots remplissent) bloque l'envoi
}

// accusé de réception automatique : n'est envoyé que si Mel l'a activé et a indiqué son modèle EmailJS « client »
async function accuse(db, fs, d){
  try {
    if (!d.email) return;
    const sc = await fs.getDoc(fs.doc(db, "site", "contenu"));
    const A = sc.exists() ? (sc.data().auto || {}) : {};
    if (!A.accuse || !A.modele) return;
    const p = String(d.nom || "").trim().split(/\s+/)[0], bj = p ? "Bonjour " + p + "," : "Bonjour,";
    const sign = "\nMelvyn";
    let sujet = "Studio Mel a bien reçu votre demande", contenu;
    if (d.type === "guide") { sujet = "Votre checklist : préparer son site en 10 étapes"; contenu = bj + "\n\nMerci pour votre intérêt ! Voici votre checklist, à garder sous la main :\nhttps://studiomel.eu/checklist-site-artisan.pdf\n\nSi vous voulez en parler, je vous offre un premier appel de 15 minutes, sans engagement : https://studiomel.eu/contact#rdv\n\nBonne préparation," + sign; }
    else if (d.type === "rdv" || d.formule === "Rendez-vous") contenu = bj + "\n\nJ’ai bien reçu votre demande de rendez-vous. Je vous confirme le créneau très vite par e-mail.\n\nÀ bientôt," + sign;
    else contenu = bj + "\n\nMerci pour votre message, je l’ai bien reçu ! Je l’étudie et je vous réponds sous 48 h, avec des idées concrètes pour votre site.\n\nEn attendant, vous pouvez voir quelques réalisations ici : https://studiomel.eu/realisations\n\nÀ très vite," + sign;
    await envoiMail("service_nszz5ip", A.modele, { email: d.email, nom: d.nom || "", sujet, contenu });
  } catch (e) { console.warn("accusé de réception", e); }
}

export async function envoyer(form, statutId, demande, merci){
  const s = document.getElementById(statutId), btn = form.querySelector("button[type=submit]");
  if (robot(form)) { s.className = "statut ok"; s.textContent = merci; form.reset(); return; }
  btn.disabled = true; btn.classList.add("loading"); btn.setAttribute("aria-busy", "true");
  s.className = "statut"; s.textContent = "Envoi en cours…";
  // envoi très rapide après l'ouverture de la page (robot, ou remplissage automatique) : on patiente, on ne jette rien
  if (performance.now() < 3000) await new Promise(r => setTimeout(r, 3000 - performance.now()));
  demande.date = new Date().toLocaleDateString("fr-FR");
  // nettoyage : pas d'espaces inutiles, longueurs limitées (les règles Firestore vérifient aussi)
  for (const k in demande) if (typeof demande[k] === "string") demande[k] = demande[k].trim().slice(0, k === "message" ? 2000 : 200);
  let enregistre = false;
  try {
    const { db, fs } = await load();
    const { titre, ...fiche } = demande;
    try { await fs.addDoc(fs.collection(db, "devis"), { ...fiche, statut: "nouveau", createdAt: fs.serverTimestamp() }); enregistre = true; } catch (err) { console.error(err); }
    try { await envoiMail("service_nszz5ip", "template_ab96u3d", demande); }
    catch (err) { if (!enregistre) throw err; console.warn("notification e-mail non envoyée, demande enregistrée", err); }
    accuse(db, fs, demande);   // accusé de réception au visiteur (réglé dans les Paramètres de l'ERP)
    s.classList.add("ok"); s.textContent = merci;
    form.reset(); form.dispatchEvent(new Event("reset-done"));
  } catch (err) {
    console.error(err); ready = null;
    s.classList.add(enregistre ? "ok" : "ko");
    s.innerHTML = enregistre
      ? "Votre demande est bien enregistrée. Je vous réponds sous 48 h. Pensez à vérifier vos courriers indésirables (spams) si vous ne voyez rien arriver."
      : "L’envoi n’a pas fonctionné. Réessayez dans un instant, ou contactez-moi directement au <a href=\"tel:+33604159858\">06 04 15 98 58</a> ou à <a href=\"mailto:studio-mel@outlook.fr\">studio-mel@outlook.fr</a>.";
  }
  btn.disabled = false; btn.classList.remove("loading"); btn.removeAttribute("aria-busy");
}

