const STAFF_PORTAL_PATHS = [
  '/admin',
  '/admin-login',
  '/admin-register',
  '/super-admin',
  '/theatre-admin',
];

export function isStaffPortalPath(pathname = window.location.pathname) {
  return STAFF_PORTAL_PATHS.includes(pathname);
}

export const TixifyLocation = {
  get() {
    try {
      return JSON.parse(localStorage.getItem('tixify_city') || 'null');
    } catch {
      return null;
    }
  },
  set(city) {
    if (city?.id) {
      localStorage.setItem(
        'tixify_city',
        JSON.stringify({ id: city.id, name: city.name, state: city.state || '' })
      );
    }
  },
  clear() {
    localStorage.removeItem('tixify_city');
  },
};

export function getPortalUser() {
  try {
    return JSON.parse(sessionStorage.getItem('tixify_portal_user') || 'null');
  } catch {
    sessionStorage.removeItem('tixify_portal_user');
    return null;
  }
}

export function getCustomerUser() {
  try {
    const raw = localStorage.getItem('bms_user');
    return raw ? JSON.parse(raw) : null;
  } catch {
    localStorage.removeItem('bms_user');
    return null;
  }
}

export function getLoggedInUser(pathname = window.location.pathname) {
  if (isStaffPortalPath(pathname)) {
    return getPortalUser();
  }
  return getCustomerUser();
}

export function setStoredCustomerUser(user) {
  sessionStorage.removeItem('tixify_portal_token');
  sessionStorage.removeItem('tixify_portal_user');
  if (user?.token) {
    sessionStorage.setItem('tixify_customer_token', user.token);
  }
  const safeUser = { ...user };
  delete safeUser.token;
  localStorage.setItem('bms_user', JSON.stringify(safeUser));
  return safeUser;
}

export function setStoredPortalUser(user) {
  if (!user?.token) {
    throw new Error('The portal did not return a secure sign-in session.');
  }
  localStorage.removeItem('bms_user');
  sessionStorage.removeItem('tixify_customer_token');
  sessionStorage.setItem('tixify_portal_token', user.token);
  const safeUser = { ...user };
  delete safeUser.token;
  sessionStorage.setItem('tixify_portal_user', JSON.stringify(safeUser));
  return safeUser;
}

export function clearCustomerSession() {
  localStorage.removeItem('bms_user');
  sessionStorage.removeItem('tixify_customer_token');
}

export function clearPortalSession() {
  sessionStorage.removeItem('tixify_portal_token');
  sessionStorage.removeItem('tixify_portal_user');
}
