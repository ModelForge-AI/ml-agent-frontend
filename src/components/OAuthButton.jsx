import { Github, Mail } from 'lucide-react';

export default function OAuthButton({ provider, onClick, disabled = false }) {
  const config = {
    google: {
      label: 'Continue with Google',
      icon: Mail,
      className: 'bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-200 border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-600 shadow-sm hover:shadow-md'
    },
    github: {
      label: 'Continue with GitHub',
      icon: Github,
      className: 'bg-gray-900 dark:bg-gray-800 text-white border-gray-900 dark:border-gray-700 hover:bg-gray-800 dark:hover:bg-gray-700 shadow-sm hover:shadow-md'
    }
  };

  const providerConfig = config[provider];
  if (!providerConfig) return null;

  const Icon = providerConfig.icon;

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`w-full flex items-center justify-center gap-3 px-4 py-3 rounded-xl font-semibold transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed transform hover:scale-[1.02] active:scale-[0.98] border ${providerConfig.className}`}
    >
      <Icon className="w-5 h-5" />
      <span>{providerConfig.label}</span>
    </button>
  );
}

