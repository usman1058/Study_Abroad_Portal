import styles from "./password-checklist.module.css";

const RULES = [
  { key: "length", label: "At least 8 characters", test: (value: string) => value.length >= 8 },
  { key: "letter", label: "One letter", test: (value: string) => /[A-Za-z]/.test(value) },
  { key: "number", label: "One number", test: (value: string) => /[0-9]/.test(value) },
] as const;

export function isStrongPassword(value: string): boolean {
  return RULES.every((rule) => rule.test(value));
}

export function PasswordChecklist({ value, id }: { value: string; id?: string }) {
  const checks = RULES.map((rule) => ({ ...rule, passed: rule.test(value) }));
  const met = checks.filter(({ passed }) => passed).length;
  const commonPattern = /^(?:password|passw0rd|qwerty|letmein|welcome|123456|abcdefgh)|^(.{1,4})\1{2,}$/i.test(value);
  const meetsRequirements = met === RULES.length;
  const stronger = meetsRequirements && value.length >= 12 && new Set(value.toLowerCase()).size >= 8;
  const level = !value ? 0 : commonPattern ? 1 : stronger ? 4 : meetsRequirements ? 3 : met > 1 ? 2 : 1;
  const status = commonPattern ? "Easy to guess" : ["Start typing", "Weak", "Needs more work", "Meets requirements", "Stronger"][level];

  return (
    <div id={id} className={styles.checklist} data-level={level}>
      <p className={styles.summary} role="status">Password strength <strong>{status}</strong></p>
      <div className={styles.meter} aria-hidden="true">
        {[1, 2, 3, 4].map((step) => <span key={step} data-filled={step <= level} />)}
      </div>
      <ul className={styles.rules}>
        {checks.map(({ key, label, passed }) => (
          <li key={key} data-met={passed}>
            <span aria-hidden="true">{passed ? "✓" : "○"}</span> {label}
            <span className="sr-only">{passed ? " (met)" : " (not met)"}</span>
          </li>
        ))}
      </ul>
      <p>Use a longer, unique password for better protection.</p>
    </div>
  );
}

export function PasswordMatch({ password, confirmation, id }: { password: string; confirmation: string; id: string }) {
  const matches = password === confirmation;
  return <p id={id} className={styles.match} data-matches={matches} role="status">
    {confirmation && (matches ? "Passwords match." : "Passwords don’t match yet.")}
  </p>;
}
