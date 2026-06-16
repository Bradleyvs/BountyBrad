/**
 * Bounty Hunter Dark Western Theme Configuration
 * 
 * This file contains all centralized theme colors, classes, and utilities
 * for the dark western theme applied across the entire Bounty Portal.
 */

// ============================================================================
// THEME COLORS
// ============================================================================

export const themeColors = {
  // Primary Colors (Amber/Orange gradient)
  primary: {
    amber: {
      50: '#fffbeb',
      100: '#fef3c7',
      200: '#fde68a',
      300: '#fcd34d',
      400: '#fbbf24', // Main amber
      500: '#f59e0b',
      600: '#d97706', // Button gradient start
      700: '#b45309',
      800: '#92400e',
      900: '#78350f',
    },
    orange: {
      400: '#fb923c',
      500: '#f97316',
      600: '#ea580c', // Button gradient end
      700: '#c2410c',
      800: '#9a3412',
      900: '#7c2d12',
    },
  },
  
  // Background Colors (Gray/Black)
  background: {
    dark: '#111827',      // gray-900
    darker: '#030712',    // gray-950
    card: 'rgba(17, 24, 39, 0.95)', // gray-900/95
    overlay: 'rgba(0, 0, 0, 0.75)',  // black/75
    input: 'rgba(31, 41, 55, 0.5)',  // gray-800/50
    hover: 'rgba(17, 24, 39, 0.5)',  // gray-900/50
  },
  
  // Text Colors
  text: {
    primary: '#ffffff',
    secondary: '#d1d5db',   // gray-300
    muted: '#9ca3af',       // gray-400
    placeholder: '#6b7280', // gray-500
  },
  
  // Border Colors
  border: {
    primary: 'rgba(217, 119, 6, 0.5)',  // amber-600/50
    secondary: 'rgba(217, 119, 6, 0.3)', // amber-600/30
    focus: '#f59e0b',                    // amber-500
  },
  
  // Status Colors
  status: {
    success: {
      bg: 'rgba(34, 197, 94, 0.3)',  // green-500/30
      text: '#86efac',               // green-300
      border: 'rgba(34, 197, 94, 0.5)',
    },
    error: {
      bg: 'rgba(239, 68, 68, 0.3)',  // red-500/30
      text: '#fca5a5',               // red-400
      border: 'rgba(239, 68, 68, 0.5)',
    },
    warning: {
      bg: 'rgba(251, 146, 60, 0.3)', // orange-400/30
      text: '#fdba74',               // orange-300
      border: 'rgba(251, 146, 60, 0.5)',
    },
    info: {
      bg: 'rgba(251, 191, 36, 0.3)', // amber-400/30
      text: '#fde68a',               // amber-200
      border: 'rgba(251, 191, 36, 0.5)',
    },
  },
};

// ============================================================================
// THEME CLASSES
// ============================================================================

export const themeClasses = {
  // Page Container
  page: {
    base: 'min-h-screen bg-gray-900',
    withBackground: 'min-h-screen relative bg-cover bg-center bg-no-repeat',
    overlay: 'absolute inset-0 bg-black/75 backdrop-blur-sm',
    content: 'relative z-10',
  },
  
  // Card Styles
  card: {
    base: 'bg-gray-900/95 backdrop-blur-md border-2 border-amber-600/50 shadow-2xl',
    header: 'border-b border-amber-600/30',
    hover: 'hover:border-amber-500 transition-colors',
    gradient: 'bg-gradient-to-br from-gray-900 to-gray-800 border-2 border-amber-600/50',
  },
  
  // Button Styles
  button: {
    primary: 'bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-700 hover:to-orange-700 text-white font-semibold shadow-lg transition-all',
    secondary: 'border-2 border-amber-600/50 text-amber-400 hover:bg-amber-900/30 hover:border-amber-500 transition-all',
    ghost: 'text-amber-400 hover:text-amber-300 hover:bg-gray-900/50 border border-amber-600/30',
    danger: 'bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 text-white',
    success: 'bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-white',
  },
  
  // Form Input Styles
  input: {
    base: 'bg-gray-800/50 border-amber-600/30 text-white placeholder:text-gray-500 focus:border-amber-500 focus:ring-amber-500',
    error: 'border-red-500/50 focus:border-red-500',
    disabled: 'bg-gray-800/30 text-gray-500 cursor-not-allowed',
  },
  
  // Label Styles
  label: {
    base: 'text-gray-300 font-medium',
    required: "after:content-['*'] after:ml-0.5 after:text-red-400",
  },
  
  // Badge Styles
  badge: {
    primary: 'bg-amber-900/30 text-amber-400 border border-amber-600/50',
    success: 'bg-green-900/30 text-green-400 border border-green-600/50',
    error: 'bg-red-900/30 text-red-400 border border-red-600/50',
    warning: 'bg-orange-900/30 text-orange-400 border border-orange-600/50',
    info: 'bg-blue-900/30 text-blue-400 border border-blue-600/50',
    neutral: 'bg-gray-800/50 text-gray-300 border border-gray-600/50',
  },
  
  // Text Gradient
  textGradient: {
    primary: 'bg-gradient-to-r from-amber-400 to-orange-500 bg-clip-text text-transparent',
    secondary: 'bg-gradient-to-r from-amber-300 to-orange-400 bg-clip-text text-transparent',
  },
  
  // Tab Styles
  tab: {
    list: 'bg-gray-800/80 border border-amber-600/30',
    trigger: 'data-[state=active]:bg-amber-600 data-[state=active]:text-white text-gray-300 hover:text-white',
    content: 'mt-6',
  },
  
  // Header/Hero Styles
  header: {
    gradient: 'bg-gradient-to-br from-gray-800 via-amber-900 to-orange-900 border-b border-amber-700/30 shadow-2xl',
    title: 'text-4xl font-bold text-white drop-shadow-lg',
    subtitle: 'text-amber-100 text-lg font-medium',
  },
  
  // Navigation
  navigation: {
    base: 'bg-gradient-to-r from-gray-800 via-gray-900 to-gray-800 border-b border-gray-700/50 backdrop-blur-sm sticky top-0 z-50 shadow-xl',
    link: 'text-gray-300 hover:text-amber-400 transition-colors px-3 py-2 rounded-md text-sm font-medium',
    linkActive: 'text-amber-400 bg-gray-800/50',
  },
  
  // Table Styles
  table: {
    container: 'overflow-x-auto rounded-lg border border-amber-600/30',
    header: 'bg-gradient-to-r from-gray-800 to-gray-900 border-b border-amber-600/30',
    headerCell: 'px-6 py-4 text-left text-xs font-semibold text-gray-300 uppercase tracking-wider',
    row: 'border-b border-gray-800 hover:bg-gray-800/50 transition-colors',
    cell: 'px-6 py-4 text-gray-300',
  },
  
  // Dialog/Modal
  dialog: {
    overlay: 'bg-black/80 backdrop-blur-sm',
    content: 'bg-gray-900 border-2 border-amber-600/50 text-gray-100',
    header: 'border-b border-amber-600/30',
    title: 'text-2xl font-bold text-white',
    description: 'text-gray-300',
  },
  
  // Select/Dropdown
  select: {
    trigger: 'bg-gray-800/50 border-amber-600/30 text-white focus:border-amber-500',
    content: 'bg-gray-900 border-2 border-amber-600/50 text-white',
    item: 'focus:bg-amber-900/30 focus:text-amber-400',
  },
  
  // Radio/Checkbox
  radio: {
    container: 'border-2 border-amber-600/30 bg-gray-800/30 rounded-lg p-4 cursor-pointer hover:border-amber-500 transition-colors',
    button: 'border-amber-600 text-amber-600',
    label: 'text-white font-semibold',
    description: 'text-gray-400 text-sm',
  },
  
  // Loading State
  loading: {
    spinner: 'animate-spin text-amber-400',
    container: 'flex items-center justify-center min-h-screen bg-gray-900',
    text: 'text-gray-300',
  },
  
  // Error/Message States
  message: {
    error: 'text-red-400',
    success: 'text-green-400',
    warning: 'text-amber-400',
    info: 'text-blue-400',
  },
};

// ============================================================================
// BACKGROUND IMAGES
// ============================================================================

export const themeImages = {
  background: {
    western: 'https://i.ibb.co/s9QsxnhY/cowboy-going-old-western-town.jpg',
  },
  logo: {
    icon: 'https://i.ibb.co/RG09BJWC/icon-transparent-237853e.png',
    horizontal: 'https://i.ibb.co/B2YqG7Y0/logo-horizontal-transparent.png',
  },
};

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

/**
 * Combines theme classes with custom classes
 */
export function cn(...classes: (string | undefined | null | false)[]): string {
  return classes.filter(Boolean).join(' ');
}

/**
 * Get role-specific badge styling
 */
export function getRoleBadge(role: string): string {
  const badges: Record<string, string> = {
    admin: 'bg-purple-900/30 text-purple-400 border border-purple-600/50',
    partner: 'bg-blue-900/30 text-blue-400 border border-blue-600/50',
    user: 'bg-gray-800/50 text-gray-300 border border-gray-600/50',
  };
  return badges[role] || badges.user;
}

/**
 * Get status badge styling
 */
export function getStatusBadge(status: string): string {
  const badges: Record<string, string> = {
    pending: themeClasses.badge.warning,
    approved: themeClasses.badge.success,
    rejected: themeClasses.badge.error,
    active: themeClasses.badge.success,
    inactive: themeClasses.badge.neutral,
    completed: themeClasses.badge.success,
    'in-progress': themeClasses.badge.info,
  };
  return badges[status] || themeClasses.badge.neutral;
}

/**
 * Apply background image with overlay
 */
export function getBackgroundStyle(imageUrl: string = themeImages.background.western) {
  return {
    backgroundImage: `url(${imageUrl})`,
    backgroundSize: 'cover',
    backgroundPosition: 'center',
    backgroundRepeat: 'no-repeat',
  };
}

/**
 * Get icon background based on context
 */
export function getIconBg(variant: 'primary' | 'success' | 'error' | 'warning' | 'info' = 'primary'): string {
  const backgrounds: Record<string, string> = {
    primary: 'bg-amber-900/30 p-2 rounded-lg',
    success: 'bg-green-900/30 p-2 rounded-lg',
    error: 'bg-red-900/30 p-2 rounded-lg',
    warning: 'bg-orange-900/30 p-2 rounded-lg',
    info: 'bg-blue-900/30 p-2 rounded-lg',
  };
  return backgrounds[variant];
}

/**
 * Get responsive padding for pages
 */
export const responsivePadding = 'px-4 sm:px-6 lg:px-8';

/**
 * Get responsive container width
 */
export const containerWidth = 'max-w-7xl mx-auto';
