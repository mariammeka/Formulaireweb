import { useState } from "react";
import { auth, db } from "./firebase"; // ← ton fichier firebase.js
import { createUserWithEmailAndPassword, updateProfile } from "firebase/auth";
import { doc, setDoc, serverTimestamp } from "firebase/firestore";

const genderOptions = [
  { value: "homme", label: "Homme", icon: "♂" },
  { value: "femme", label: "Femme", icon: "♀" },
  { value: "autre", label: "Autre", icon: "⚬" },
];

const EyeIcon = ({ open }) => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    {open ? (
      <>
        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
        <circle cx="12" cy="12" r="3"/>
      </>
    ) : (
      <>
        <path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94"/>
        <path d="M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19"/>
        <line x1="1" y1="1" x2="23" y2="23"/>
      </>
    )}
  </svg>
);

export default function App() {
  const [form, setForm] = useState({
    sexe: "",
    nom: "",
    prenom: "",
    email: "",
    motDePasse: "",
    confirmation: "",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [errors, setErrors] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [focused, setFocused] = useState(null);

  const validate = () => {
    const e = {};
    if (!form.sexe) e.sexe = "Veuillez sélectionner votre genre.";
    if (!form.nom.trim()) e.nom = "Le nom est requis.";
    if (!form.prenom.trim()) e.prenom = "Le prénom est requis.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = "Email invalide.";
    if (form.motDePasse.length < 8) e.motDePasse = "Au moins 8 caractères.";
    if (form.motDePasse !== form.confirmation) e.confirmation = "Les mots de passe ne correspondent pas.";
    return e;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
    if (errors[name]) setErrors((er) => ({ ...er, [name]: undefined }));
  };

  const handleGender = (value) => {
    setForm((f) => ({ ...f, sexe: value }));
    if (errors.sexe) setErrors((er) => ({ ...er, sexe: undefined }));
  };

  // ── Traduction des erreurs Firebase ───────────────────────────────────────
  const firebaseErrorMessage = (code) => {
    switch (code) {
      case "auth/email-already-in-use":
        return "Cet email est déjà utilisé par un autre compte.";
      case "auth/invalid-email":
        return "L'adresse email est invalide.";
      case "auth/weak-password":
        return "Le mot de passe est trop faible (min. 6 caractères).";
      case "auth/network-request-failed":
        return "Erreur réseau. Vérifiez votre connexion internet.";
      default:
        return "Une erreur est survenue. Veuillez réessayer.";
    }
  };

  const handleSubmit = async () => {
    const e = validate();
    if (Object.keys(e).length) { setErrors(e); return; }

    setLoading(true);
    try {
      // ── 1. Créer le compte dans Firebase Auth ─────────────────────────────
      const { user } = await createUserWithEmailAndPassword(
        auth,
        form.email,
        form.motDePasse
      );

      // ── 2. Mettre à jour le displayName de l'utilisateur ──────────────────
      await updateProfile(user, {
        displayName: `${form.prenom} ${form.nom}`,
      });

      // ── 3. Sauvegarder les infos dans Firestore ───────────────────────────
      // Collection "users" → document avec l'UID de l'utilisateur
      await setDoc(doc(db, "users", user.uid), {
        uid:       user.uid,
        sexe:      form.sexe,
        nom:       form.nom,
        prenom:    form.prenom,
        email:     form.email,
        createdAt: serverTimestamp(), // horodatage serveur Firebase
      });

      // ── 4. Succès ─────────────────────────────────────────────────────────
      setSubmitted(true);

    } catch (err) {
      // Affiche un message d'erreur lisible selon le code Firebase
      setErrors({ global: firebaseErrorMessage(err.code) });
    } finally {
      setLoading(false);
    }
  };

  if (submitted) {
    return (
      <div style={styles.page}>
        <div style={styles.card}>
          <div style={styles.successCircle}>✓</div>
          <h2 style={{ ...styles.title, marginTop: 24 }}>Compte créé !</h2>
          <p style={styles.successText}>
            Bienvenue, <strong>{form.prenom} {form.nom}</strong>.<br/>
            Votre compte a bien été enregistré dans Firebase.
          </p>
        </div>
        <style>{globalStyles}</style>
      </div>
    );
  }

  return (
    <div style={styles.page}>
      <div style={styles.card}>
        {/* Header */}
        <div style={styles.header}>
          <div style={styles.logoMark}>✦</div>
          <h1 style={styles.title}>Créer un compte</h1>
          <p style={styles.subtitle}>Rejoignez-nous en quelques instants</p>
        </div>

        {/* Global Firebase error */}
        {errors.global && <div style={styles.globalError}>{errors.global}</div>}

        {/* Genre */}
        <div style={styles.field}>
          <label style={styles.label}>Genre</label>
          <div style={styles.genderRow}>
            {genderOptions.map((g) => (
              <button
                key={g.value}
                type="button"
                onClick={() => handleGender(g.value)}
                style={{
                  ...styles.genderBtn,
                  ...(form.sexe === g.value ? styles.genderBtnActive : {}),
                }}
              >
                <span style={styles.genderIcon}>{g.icon}</span>
                <span>{g.label}</span>
              </button>
            ))}
          </div>
          {errors.sexe && <span style={styles.error}>{errors.sexe}</span>}
        </div>

        {/* Nom / Prénom */}
        <div style={styles.row}>
          <div style={{ ...styles.field, flex: 1 }}>
            <label style={styles.label}>Nom</label>
            <input
              name="nom"
              value={form.nom}
              onChange={handleChange}
              onFocus={() => setFocused("nom")}
              onBlur={() => setFocused(null)}
              placeholder="Dupont"
              style={{ ...styles.input, ...(focused === "nom" ? styles.inputFocused : {}), ...(errors.nom ? styles.inputError : {}) }}
            />
            {errors.nom && <span style={styles.error}>{errors.nom}</span>}
          </div>
          <div style={{ ...styles.field, flex: 1 }}>
            <label style={styles.label}>Prénom</label>
            <input
              name="prenom"
              value={form.prenom}
              onChange={handleChange}
              onFocus={() => setFocused("prenom")}
              onBlur={() => setFocused(null)}
              placeholder="Marie"
              style={{ ...styles.input, ...(focused === "prenom" ? styles.inputFocused : {}), ...(errors.prenom ? styles.inputError : {}) }}
            />
            {errors.prenom && <span style={styles.error}>{errors.prenom}</span>}
          </div>
        </div>

        {/* Email */}
        <div style={styles.field}>
          <label style={styles.label}>Adresse email</label>
          <input
            name="email"
            type="email"
            value={form.email}
            onChange={handleChange}
            onFocus={() => setFocused("email")}
            onBlur={() => setFocused(null)}
            placeholder="marie.dupont@email.com"
            style={{ ...styles.input, ...(focused === "email" ? styles.inputFocused : {}), ...(errors.email ? styles.inputError : {}) }}
          />
          {errors.email && <span style={styles.error}>{errors.email}</span>}
        </div>

        {/* Mot de passe */}
        <div style={styles.field}>
          <label style={styles.label}>Mot de passe</label>
          <div style={styles.passwordWrap}>
            <input
              name="motDePasse"
              type={showPassword ? "text" : "password"}
              value={form.motDePasse}
              onChange={handleChange}
              onFocus={() => setFocused("motDePasse")}
              onBlur={() => setFocused(null)}
              placeholder="8 caractères minimum"
              style={{ ...styles.input, paddingRight: 44, ...(focused === "motDePasse" ? styles.inputFocused : {}), ...(errors.motDePasse ? styles.inputError : {}) }}
            />
            <button type="button" onClick={() => setShowPassword((v) => !v)} style={styles.eyeBtn}>
              <EyeIcon open={showPassword} />
            </button>
          </div>
          {errors.motDePasse && <span style={styles.error}>{errors.motDePasse}</span>}
          {form.motDePasse && (
            <div style={styles.strengthBar}>
              {[1,2,3,4].map((i) => (
                <div key={i} style={{
                  ...styles.strengthSegment,
                  background: form.motDePasse.length >= i * 3 ? strengthColor(form.motDePasse) : "#e2e8f0",
                }} />
              ))}
              <span style={styles.strengthLabel}>{strengthLabel(form.motDePasse)}</span>
            </div>
          )}
        </div>

        {/* Confirmation */}
        <div style={styles.field}>
          <label style={styles.label}>Confirmer le mot de passe</label>
          <div style={styles.passwordWrap}>
            <input
              name="confirmation"
              type={showConfirm ? "text" : "password"}
              value={form.confirmation}
              onChange={handleChange}
              onFocus={() => setFocused("confirmation")}
              onBlur={() => setFocused(null)}
              placeholder="Répétez le mot de passe"
              style={{ ...styles.input, paddingRight: 44, ...(focused === "confirmation" ? styles.inputFocused : {}), ...(errors.confirmation ? styles.inputError : {}) }}
            />
            <button type="button" onClick={() => setShowConfirm((v) => !v)} style={styles.eyeBtn}>
              <EyeIcon open={showConfirm} />
            </button>
          </div>
          {errors.confirmation && <span style={styles.error}>{errors.confirmation}</span>}
        </div>

        {/* Submit */}
        <button
          type="button"
          onClick={handleSubmit}
          disabled={loading}
          style={{ ...styles.submitBtn, ...(loading ? styles.submitBtnLoading : {}) }}
        >
          {loading ? <span style={styles.spinner} /> : "Créer mon compte →"}
        </button>

        <p style={styles.loginHint}>
          Déjà un compte ?{" "}
          <a href="#" style={styles.loginLink}>Se connecter</a>
        </p>
      </div>
      <style>{globalStyles}</style>
    </div>
  );
}

function strengthColor(pwd) {
  if (pwd.length < 6) return "#f87171";
  if (pwd.length < 10) return "#fb923c";
  if (/[^a-zA-Z0-9]/.test(pwd)) return "#34d399";
  return "#60a5fa";
}
function strengthLabel(pwd) {
  if (pwd.length < 6) return "Faible";
  if (pwd.length < 10) return "Moyen";
  if (/[^a-zA-Z0-9]/.test(pwd)) return "Fort";
  return "Bien";
}

const styles = {
  page: {
    minHeight: "100vh",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    background: "linear-gradient(135deg, #0f172a 0%, #1e293b 50%, #0f172a 100%)",
    fontFamily: "'Georgia', 'Times New Roman', serif",
    padding: "32px 16px",
  },
  card: {
    background: "rgba(255,255,255,0.04)",
    backdropFilter: "blur(20px)",
    border: "1px solid rgba(255,255,255,0.1)",
    borderRadius: 24,
    padding: "48px 40px",
    width: "100%",
    maxWidth: 520,
    boxShadow: "0 32px 64px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.1)",
  },
  header: { textAlign: "center", marginBottom: 36 },
  logoMark: { fontSize: 28, color: "#e2c97e", marginBottom: 12 },
  title: { margin: 0, fontSize: 28, fontWeight: 700, color: "#f1f5f9", letterSpacing: "-0.5px" },
  subtitle: { margin: "8px 0 0", fontSize: 14, color: "#64748b" },
  field: { marginBottom: 20, display: "flex", flexDirection: "column" },
  row: { display: "flex", gap: 16, marginBottom: 0 },
  label: { fontSize: 12, fontWeight: 600, color: "#94a3b8", letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: 8 },
  input: {
    background: "rgba(255,255,255,0.05)",
    border: "1px solid rgba(255,255,255,0.1)",
    borderRadius: 12,
    color: "#f1f5f9",
    fontSize: 15,
    padding: "12px 16px",
    outline: "none",
    transition: "border-color 0.2s, box-shadow 0.2s",
    width: "100%",
    boxSizing: "border-box",
    fontFamily: "inherit",
  },
  inputFocused: { borderColor: "#e2c97e", boxShadow: "0 0 0 3px rgba(226,201,126,0.15)" },
  inputError: { borderColor: "#f87171" },
  passwordWrap: { position: "relative" },
  eyeBtn: {
    position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)",
    background: "none", border: "none", cursor: "pointer", color: "#64748b",
    padding: 4, display: "flex", alignItems: "center",
  },
  genderRow: { display: "flex", gap: 10 },
  genderBtn: {
    flex: 1, display: "flex", alignItems: "center", justifyContent: "center",
    gap: 8, padding: "11px 12px", borderRadius: 12,
    border: "1px solid rgba(255,255,255,0.1)", background: "rgba(255,255,255,0.04)",
    color: "#94a3b8", fontSize: 14, cursor: "pointer", transition: "all 0.18s", fontFamily: "inherit",
  },
  genderBtnActive: { background: "rgba(226,201,126,0.12)", borderColor: "#e2c97e", color: "#e2c97e" },
  genderIcon: { fontSize: 16 },
  strengthBar: { display: "flex", alignItems: "center", gap: 4, marginTop: 8 },
  strengthSegment: { height: 4, flex: 1, borderRadius: 4, transition: "background 0.3s" },
  strengthLabel: { fontSize: 11, color: "#64748b", marginLeft: 4, minWidth: 32 },
  error: { fontSize: 12, color: "#f87171", marginTop: 5 },
  globalError: {
    background: "rgba(248,113,113,0.1)", border: "1px solid rgba(248,113,113,0.3)",
    borderRadius: 10, color: "#f87171", fontSize: 13, padding: "10px 14px", marginBottom: 20,
  },
  submitBtn: {
    width: "100%", padding: "14px", borderRadius: 12, border: "none",
    background: "linear-gradient(135deg, #e2c97e, #c9a84c)", color: "#0f172a",
    fontSize: 15, fontWeight: 700, cursor: "pointer", marginTop: 8,
    letterSpacing: "0.02em", display: "flex", alignItems: "center", justifyContent: "center",
    transition: "opacity 0.2s, transform 0.1s", fontFamily: "inherit",
  },
  submitBtnLoading: { opacity: 0.7, cursor: "not-allowed" },
  spinner: {
    width: 20, height: 20,
    border: "2px solid rgba(15,23,42,0.3)", borderTop: "2px solid #0f172a",
    borderRadius: "50%", animation: "spin 0.7s linear infinite", display: "inline-block",
  },
  loginHint: { textAlign: "center", fontSize: 13, color: "#64748b", marginTop: 20 },
  loginLink: { color: "#e2c97e", textDecoration: "none", fontWeight: 600 },
  successCircle: {
    width: 72, height: 72, borderRadius: "50%",
    background: "rgba(52,211,153,0.12)", border: "2px solid #34d399",
    display: "flex", alignItems: "center", justifyContent: "center",
    fontSize: 32, color: "#34d399", margin: "0 auto",
  },
  successText: { textAlign: "center", color: "#94a3b8", fontSize: 15, lineHeight: 1.6, marginTop: 12 },
};

const globalStyles = `
  @keyframes spin { to { transform: rotate(360deg); } }
  input::placeholder { color: #475569; }
  input:-webkit-autofill { -webkit-box-shadow: 0 0 0 100px #1e293b inset !important; -webkit-text-fill-color: #f1f5f9 !important; }
  * { box-sizing: border-box; }
`;