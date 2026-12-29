import { useEffect, useState, type FormEvent } from 'react';
import { LogOut } from 'lucide-react';
import { CURRENCIES, LIMITS, type CurrencyCode, type UserProfile } from '../types/ledger';

interface SettingsViewProps {
  profile: UserProfile;
  userEmail: string | null;
  onSaveProfile: (updates: {
    displayName: string;
    bakeryName: string;
    currency: CurrencyCode;
  }) => Promise<void>;
  onSignOut: () => void;
}

export function SettingsView({ profile, userEmail, onSaveProfile, onSignOut }: SettingsViewProps) {
  const [bakeryName, setBakeryName] = useState(profile.bakeryName);
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [currency, setCurrency] = useState<CurrencyCode>(profile.currency);
  const [saving, setSaving] = useState(false);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setBakeryName(profile.bakeryName);
    setDisplayName(profile.displayName);
    setCurrency(profile.currency);
  }, [profile]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSavedMessage(null);
    if (!bakeryName.trim() || !displayName.trim()) {
      setError('Bakery name and owner display name cannot be empty.');
      return;
    }
    setSaving(true);
    try {
      await onSaveProfile({ bakeryName, displayName, currency });
      setSavedMessage('Settings saved.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save settings.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-6">
      <section className="bg-[#FFFDFB] border border-[#E8D8D0] rounded-xl p-6 sm:p-8">
        <h2 className="text-base font-semibold text-[#3B2621] mb-1">Bakery profile</h2>
        <p className="text-xs text-[#8C6F65] mb-6">
          Customize how your bakery appears across statements, CSV exports, and the workspace header.
        </p>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label htmlFor="settings-bakery" className="block text-xs font-medium text-[#6E544C] mb-1.5">
              Bakery name
            </label>
            <input
              id="settings-bakery"
              type="text"
              required
              maxLength={LIMITS.BAKERY_NAME_MAX}
              value={bakeryName}
              onChange={(e) => setBakeryName(e.target.value)}
              className="w-full px-3 py-2 text-sm text-[#3B2621] bg-[#FFFDFB] border border-[#D9C2B7] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#A6523A]/20 focus:border-[#A6523A]"
            />
          </div>

          <div>
            <label htmlFor="settings-owner" className="block text-xs font-medium text-[#6E544C] mb-1.5">
              Display name
            </label>
            <input
              id="settings-owner"
              type="text"
              required
              maxLength={LIMITS.DISPLAY_NAME_MAX}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full px-3 py-2 text-sm text-[#3B2621] bg-[#FFFDFB] border border-[#D9C2B7] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#A6523A]/20 focus:border-[#A6523A]"
            />
          </div>

          <div>
            <label htmlFor="settings-currency" className="block text-xs font-medium text-[#6E544C] mb-1.5">
              Display currency
            </label>
            <select
              id="settings-currency"
              value={currency}
              onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
              className="w-full px-3 py-2 text-sm text-[#3B2621] bg-[#FFFDFB] border border-[#D9C2B7] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#A6523A]/20 focus:border-[#A6523A]"
            >
              {CURRENCIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          {error && (
            <div className="border border-[#E6B8AD] bg-[#FBF0ED] rounded-lg px-3.5 py-2.5 text-xs text-[#8F3727]">
              {error}
            </div>
          )}

          {savedMessage && (
            <div className="border border-[#BDD4C5] bg-[#EFF6F1] rounded-lg px-3.5 py-2.5 text-xs text-[#345B43]">
              {savedMessage}
            </div>
          )}

          <div className="pt-2">
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 text-sm font-medium text-[#FFFDFB] bg-[#A6523A] rounded-lg hover:bg-[#8E432E] disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
            >
              {saving ? 'Saving...' : 'Save changes'}
            </button>
          </div>
        </form>
      </section>

      <section className="bg-[#FFFDFB] border border-[#E8D8D0] rounded-xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-sm font-semibold text-[#3B2621]">Account</h3>
          <p className="text-xs text-[#8C6F65] mt-0.5">
            {userEmail ? `Signed in as ${userEmail}` : 'Signed in with Google'}
          </p>
        </div>
        <button
          type="button"
          onClick={onSignOut}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-medium text-[#3B2621] bg-[#FFFDFB] border border-[#D9C2B7] rounded-lg hover:bg-[#F5EBE5] transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <LogOut className="w-3.5 h-3.5" />
          Sign out
        </button>
      </section>
    </div>
  );
}
