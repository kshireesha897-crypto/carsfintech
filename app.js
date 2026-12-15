
import { firebaseConfig } from './firebase-config.js';

import {
  initializeApp
} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';

import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  GoogleAuthProvider,
  signInWithPopup,
  sendPasswordResetEmail,
  updateProfile,
  RecaptchaVerifier,
  signInWithPhoneNumber,
  onAuthStateChanged,
  signOut
} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js';

import {
  getFirestore,
  doc,
  setDoc,
  getDoc,
  onSnapshot,
  serverTimestamp
} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';
const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];

async function loadComponents() {
  for (const slot of $$('[data-include]')) {
    const path = slot.dataset.include;

    try {
      const response = await fetch(path);
      if (!response.ok) throw new Error(`${response.status} ${path}`);
      slot.innerHTML = await response.text();
    } catch (error) {
      console.error('Component could not load:', error);
      slot.innerHTML = `<p class="component-error">Could not load ${path}. Please run this site using a local web server.</p>`;
    }
  }
}

function toast(message) {
  const el = $('#toast');
  if (!el) return;

  el.textContent = message;
  el.style.display = 'block';

  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => {
    el.style.display = 'none';
  }, 3600);
}

function openModal(id) {
  $('#' + id)?.classList.add('show');
}

function closeModal(id) {
  $('#' + id)?.classList.remove('show');
}

// WhatsApp
function whatsapp(message) {
  window.open(
    'https://wa.me/919346204008?text=' + encodeURIComponent(message),
    '_blank',
    'noopener'
  );
}

// Pending car enquiry
let pendingCarEnquiry = null;

function continuePendingCarEnquiry() {
  if (!pendingCarEnquiry) return;

  const { message } = pendingCarEnquiry;
  pendingCarEnquiry = null;

  closeModal('authModal');

  document.getElementById('cars')?.scrollIntoView({
    behavior: 'smooth',
    block: 'start'
  });

  whatsapp(message);
}

// Load HTML components first
await loadComponents();

if ($('#year')) {
  $('#year').textContent = new Date().getFullYear();
}

// Navigation
const nav = $('#navlinks');
const menuBtn = $('#menuBtn');

menuBtn?.addEventListener('click', () => {
  const isOpen = nav?.classList.toggle('open');
  menuBtn.setAttribute('aria-expanded', String(!!isOpen));
  menuBtn.textContent = isOpen ? '×' : '☰';
});

$$('.nav-drop-btn').forEach(button => {
  button.addEventListener('click', e => {
    e.stopPropagation();

    const parent = button.closest('.nav-dropdown');
    const willOpen = !parent.classList.contains('open');

    $$('.nav-dropdown').forEach(item => {
      item.classList.remove('open');
      $('.nav-drop-btn', item)?.setAttribute('aria-expanded', 'false');
    });

    if (willOpen) {
      parent.classList.add('open');
      button.setAttribute('aria-expanded', 'true');
    }
  });
});

$$('#navlinks a').forEach(a => {
  a.addEventListener('click', () => {
    nav?.classList.remove('open');
    menuBtn?.setAttribute('aria-expanded', 'false');

    if (menuBtn) menuBtn.textContent = '☰';

    $$('.nav-dropdown').forEach(d => d.classList.remove('open'));
  });
});

document.addEventListener('click', e => {
  if (!e.target.closest('.nav-dropdown')) {
    $$('.nav-dropdown').forEach(d => d.classList.remove('open'));
  }
});

window.addEventListener('scroll', () => {
  $('#siteHeader')?.classList.toggle('scrolled', window.scrollY > 8);
}, { passive: true });

// Hero image carousel
const heroImages = [
  'assets/car2.webp',
  'assets/car3.jpeg',
  'assets/car4.webp',
  'assets/car5.webp',
  'assets/car6.jpeg'
];

let heroIndex = 0;

setInterval(() => {
  const image = $('#heroCarImage');
  if (!image) return;

  heroIndex = (heroIndex + 1) % heroImages.length;
  image.classList.add('changing');

  setTimeout(() => {
    image.src = heroImages[heroIndex];
    image.classList.remove('changing');

    $$('.hero-image-dots span').forEach((dot, i) => {
      dot.classList.toggle('active', i === heroIndex);
    });
  }, 350);
}, 4500);

// Search vehicles
$('#searchForm')?.addEventListener('submit', e => {
  e.preventDefault();

  const name = $('#searchName').value.toLowerCase();
  const brand = $('#brandFilter').value;
  const budget = Number($('#budgetFilter').value);

  let shown = 0;

  $$('.car-card').forEach(card => {
    const match =
      (!name || card.dataset.name.toLowerCase().includes(name)) &&
      (!brand || card.dataset.brand === brand) &&
      (!budget || Number(card.dataset.price) <= budget);

    card.style.display = match ? '' : 'none';
    if (match) shown++;
  });

  if ($('#emptyResults')) {
    $('#emptyResults').style.display = shown ? 'none' : 'block';
  }
});

// Enquiry
function showEnquiry(item) {
  $('#selectedItem').value = item;
  $('#modalTitle').textContent = 'Send an enquiry';
  openModal('enquiryModal');
}

$$('.enquire').forEach(button => {
  button.addEventListener('click', () => showEnquiry(button.dataset.car));
});

$('#sellBtn')?.addEventListener('click', () => {
  showEnquiry('I want to sell my car');
  $('#modalTitle').textContent = 'Sell your car';
  $('#buyerMessage').value = 'I would like to sell my car. Please contact me.';
});

$('#enquiryForm')?.addEventListener('submit', e => {
  e.preventDefault();

  whatsapp(
    `Hello CarsFintech. Enquiry: ${$('#selectedItem').value}. Name: ${$('#buyerName').value}. Phone: ${$('#buyerPhone').value}. Message: ${$('#buyerMessage').value}`
  );

  closeModal('enquiryModal');
  e.target.reset();
});

$('#contactForm')?.addEventListener('submit', e => {
  e.preventDefault();

  const d = new FormData(e.target);

  whatsapp(
    `Hello CarsFintech. Name: ${d.get('name')}. Phone: ${d.get('phone')}. Interest: ${d.get('interest')}. Message: ${d.get('message')}`
  );
});

$$('.service-apply').forEach(button => {
  button.addEventListener('click', () => {
    const select = $('#contactForm select[name="interest"]');
    if (select) select.value = button.dataset.interest;

    $('#contact')?.scrollIntoView({ behavior: 'smooth' });
  });
});

// Modals
$$('[data-close]').forEach(button => {
  button.addEventListener('click', () => closeModal(button.dataset.close));
});

$$('.modal').forEach(modal => {
  modal.addEventListener('click', e => {
    if (e.target === modal) closeModal(modal.id);
  });
});

// Firebase Authentication
let auth = null;
let db = null;
let confirmationResult = null;
let recaptcha = null;

const configured = !Object.values(firebaseConfig).some(value =>
  String(value).includes('PASTE_YOUR_')
);

if (configured) {
  try {
    const app = initializeApp(firebaseConfig);
    db = getFirestore(app);
    auth = getAuth(app);

    if ($('#authStatus')) {
      $('#authStatus').textContent =
        'Firebase connected. Choose login, registration or OTP login.';
    }
  } catch (error) {
    console.error(error);

    if ($('#authStatus')) {
      $('#authStatus').textContent =
        'Firebase could not initialize. Check firebase-config.js.';
    }
  }
}

// Set Auth View
function setAuthView(view) {
  $$('.auth-tab').forEach(tab => {
    tab.classList.toggle('active', tab.dataset.authView === view);
  });

  $('#loginForm')?.classList.toggle('hidden', view !== 'login');
  $('#registerForm')?.classList.toggle('hidden', view !== 'register');
  $('#phoneForm')?.classList.toggle('hidden', view !== 'phone');
}

// Login button
$('#loginBtn')?.addEventListener('click', () => {
  if (auth?.currentUser) return;

  setAuthView('login');
  openModal('authModal');
});

// Back to website button
document.addEventListener('click', event => {
  const button = event.target.closest('#backToWebsite');

  if (!button) return;

  event.preventDefault();
  event.stopPropagation();
  event.stopImmediatePropagation();

  button.type = 'button';

  closeModal('authModal');
  hideCustomerDashboard();

  requestAnimationFrame(() => {
    document.getElementById('cars')?.scrollIntoView({
      behavior: 'smooth',
      block: 'start'
    });
  });
}, true);

// Handle car enquiry with login requirement
window.addEventListener('carsfintech:car-enquiry', event => {
  const message = event.detail?.message;
  if (!message) return;

  // Already logged in
  if (auth?.currentUser) {
    closeModal('authModal');
    whatsapp(message);
    return;
  }

  if (!auth) {
    toast('Please check Firebase configuration.');
    return;
  }

  pendingCarEnquiry = { message };

  setAuthView('login');
  openModal('authModal');
});

// Load Buy Cars
await import('./buy-cars.js');

// Backend profile API
const BACKEND_API_URL = 'http://127.0.0.1:8001';

async function callBackendProfile(user, method = 'GET', fields = null) {
  const idToken = await user.getIdToken();

  const response = await fetch(`${BACKEND_API_URL}/api/account/profile`, {
    method,
    headers: {
      Authorization: `Bearer ${idToken}`,
      ...(fields ? { 'Content-Type': 'application/json' } : {})
    },
    ...(fields ? { body: JSON.stringify(fields) } : {})
  });

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(`Backend profile API failed (${response.status}): ${detail}`);
  }

  return response.json();
}

// Save or load user profile
async function saveOrLoadUserProfile(user, fallbackName = '') {
  const profileRef = doc(db, 'users', user.uid);
  const profileSnap = await getDoc(profileRef);
  const oldData = profileSnap.exists() ? profileSnap.data() : {};

  const profile = {
    uid: user.uid,
    name: user.displayName || oldData.name || fallbackName,
    email: user.email || oldData.email || '',
    phone: user.phoneNumber || oldData.phone || '',
    updatedAt: serverTimestamp()
  };

  if (!profileSnap.exists()) {
    profile.createdAt = serverTimestamp();
  }

  await setDoc(profileRef, profile, { merge: true });

  try {
    const backendProfile = await callBackendProfile(user, 'GET');

    const fields = {
      full_name: profile.name || backendProfile.full_name || '',
      phone: profile.phone || backendProfile.phone || ''
    };

    const synced = await callBackendProfile(user, 'PATCH', fields);

    return {
      ...oldData,
      ...profile,
      name: synced.full_name || fields.full_name,
      phone: synced.phone || fields.phone,
      financePreference: synced.finance_preference,
      alertsOptedIn: synced.alerts_opted_in
    };
  } catch (error) {
    console.warn(
      'Backend profile sync unavailable; Firebase client profile remains active.',
      error
    );

    return { ...oldData, ...profile };
  }
}

// Customer Dashboard
function showCustomerDashboard(user, profile = {}) {
  const name =
    profile.name ||
    user.displayName ||
    user.email?.split('@')[0] ||
    'Customer';

  const initials =
    name.split(/\s+/).filter(Boolean).slice(0, 2)
      .map(part => part[0]).join('').toUpperCase() || 'CF';

  $('#home')?.classList.add('dashboard-mode');
  document.body.classList.add('dashboard-active');
  $('#customerDashboard')?.classList.remove('hidden');

  if ($('#dashboardName')) $('#dashboardName').textContent = name;
  if ($('#dashboardProfileName')) $('#dashboardProfileName').textContent = name;

  if ($('#dashboardProfileEmail')) {
    $('#dashboardProfileEmail').textContent =
      user.email || user.phoneNumber || '—';
  }

  if ($('#dashboardAvatar')) {
    $('#dashboardAvatar').textContent = initials;
  }
}

function hideCustomerDashboard() {
  $('#home')?.classList.remove('dashboard-mode');
  document.body.classList.remove('dashboard-active');
  $('#customerDashboard')?.classList.add('hidden');
}

// Firebase auth state
if (auth) {
  onAuthStateChanged(auth, async user => {
    const loginBtn = $('#loginBtn');
    const accountDropdown = $('#accountDropdown');

    if (user) {
      closeModal('authModal');

      loginBtn?.classList.add('hidden');
      accountDropdown?.classList.remove('hidden');

      try {
        const profile = await saveOrLoadUserProfile(user);
        showCustomerDashboard(user, profile);
      } catch (error) {
        console.error('Profile loading error:', error);
        showCustomerDashboard(user);
      }
    } else {
      loginBtn?.classList.remove('hidden');
      accountDropdown?.classList.add('hidden');
      $('#accountMenu')?.classList.add('hidden');
      hideCustomerDashboard();
    }
  });
}

// Account menu
$('#accountBtn')?.addEventListener('click', () => {
  $('#accountMenu')?.classList.toggle('hidden');
});
$('#myProfileBtn')?.addEventListener('click', () => {
  $('#accountMenu')?.classList.add('hidden');
  navigate('profile');
});
document.addEventListener('click', event => {
  if (!event.target.closest('#accountDropdown')) {
    $('#accountMenu')?.classList.add('hidden');
  }
});

// Logout
$('#logoutBtn')?.addEventListener('click', async () => {
  try {
    await signOut(auth);
    hideCustomerDashboard();
    toast('Logged out successfully.');
  } catch (error) {
    toast(error.message);
  }
});

// Profile
async function openProfile() {
  const user = auth?.currentUser;
  if (!user) return toast('Please login first.');

  try {
    const profileSnap = await getDoc(doc(db, 'users', user.uid));
    const profile = profileSnap.exists() ? profileSnap.data() : {};

    const name = profile.name || user.displayName || 'Customer';

    const initials =
      name.split(/\s+/).filter(Boolean).slice(0, 2)
        .map(part => part[0]).join('').toUpperCase() || 'CF';

    $('#profileAvatar').textContent = initials;
    $('#profileDisplayName').textContent = name;
    $('#profileNameValue').textContent = name;
    $('#profileEmailValue').textContent =
      profile.email || user.email || 'Not available';
    $('#profilePhoneValue').textContent =
      profile.phone || user.phoneNumber || 'Not available';

    $('#accountMenu')?.classList.add('hidden');
    openModal('profileModal');
  } catch (error) {
    console.error('Profile loading error:', error);
    toast('Unable to load profile.');
  }
}

$('#profileBtn')?.addEventListener('click', openProfile);
$('#dashboardProfileBtn')?.addEventListener('click', openProfile);

$('#dashboardHomeBtn')?.addEventListener('click', () => {
  hideCustomerDashboard();
  window.scrollTo({ top: 0, behavior: 'smooth' });
});

function requireFirebase() {
  if (!auth) {
    toast('Check your Firebase configuration first.');
    return false;
  }

  return true;
}

// Auth tabs
$$('.auth-tab').forEach(tab => {
  tab.addEventListener('click', () => setAuthView(tab.dataset.authView));
});

// Registration
$('#registerForm')?.addEventListener('submit', async e => {
  e.preventDefault();

  if (!requireFirebase()) return;

  if (!$('#registerOptin')?.checked) {
    toast('Please agree to the Terms of Service and Privacy Policy.');
    return;
  }

  try {
    const name = $('#registerName').value.trim();

    const credential = await createUserWithEmailAndPassword(
      auth,
      $('#registerEmail').value,
      $('#registerPassword').value
    );

    await updateProfile(credential.user, {
      displayName: name
    });

    await saveOrLoadUserProfile(credential.user, name);

    $('#authStatus').textContent = 'Account created successfully.';
    toast('Registration successful.');

    closeModal('authModal');
    showCustomerDashboard(credential.user, { name });

    e.target.reset();

    continuePendingCarEnquiry();

  } catch (error) {
    console.error(error);
    toast(error.message);
  }
});

// Email Login
$('#loginForm')?.addEventListener('submit', async e => {
  e.preventDefault();

  if (!requireFirebase()) return;

  if (!$('#loginOptin')?.checked) {
    toast('Please agree to the Terms of Service and Privacy Policy.');
    return;
  }

  try {
    const credential = await signInWithEmailAndPassword(
      auth,
      $('#loginEmail').value,
      $('#loginPassword').value
    );

    const profile = await saveOrLoadUserProfile(credential.user);

    $('#authStatus').textContent =
      'Welcome ' + (profile.name || credential.user.email);

    toast('Login successful.');

    closeModal('authModal');
    showCustomerDashboard(credential.user, profile);

    continuePendingCarEnquiry();

  } catch (error) {
    console.error(error);
    toast(error.message);
  }
});

// Google authentication
$$('[data-google-auth]').forEach(button => {
  button.addEventListener('click', async () => {
    if (!requireFirebase()) return;

    const consent = button.closest('form')
      ?.querySelector('[data-testid="auth-optin-checkbox"]');

    if (consent && !consent.checked) {
      toast('Please agree to the Terms of Service and Privacy Policy.');
      return;
    }

    const originalText = button.textContent;
    button.disabled = true;
    button.textContent = 'Connecting to Google...';

    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });

      const result = await signInWithPopup(auth, provider);

      const profile = await saveOrLoadUserProfile(
        result.user,
        result.user.displayName || ''
      );

      closeModal('authModal');
      showCustomerDashboard(result.user, profile);
      toast('Google sign-in successful.');

      continuePendingCarEnquiry();

    } catch (error) {
      console.error('Google sign-in error:', error);

      if (error.code === 'auth/popup-closed-by-user') {
        toast('Google sign-in was cancelled.');
      } else if (error.code === 'auth/unauthorized-domain') {
        toast('Add this website domain in Firebase Authentication authorized domains.');
      } else {
        toast(error.message || 'Google sign-in failed.');
      }
    } finally {
      button.disabled = false;
      button.textContent = originalText;
    }
  });
});

// Forgot password
$('#forgotBtn')?.addEventListener('click', async () => {
  if (!requireFirebase()) return;

  const email = $('#loginEmail').value.trim();

  if (!email) {
    toast('Enter your email address first.');
    return;
  }

  try {
    await sendPasswordResetEmail(auth, email);
    toast('Password reset email sent.');
  } catch (error) {
    toast(error.message);
  }
});

// Send OTP
$('#sendOtpBtn')?.addEventListener('click', async () => {
  if (!requireFirebase()) return;

  const phone = $('#phoneNumber').value.trim();

  if (!/^\+[1-9]\d{7,14}$/.test(phone)) {
    toast('Enter phone number with country code, e.g. +919XXXXXXXXX');
    return;
  }

  try {
    if (!recaptcha) {
      recaptcha = new RecaptchaVerifier(
        auth,
        'recaptcha-container',
        { size: 'normal' }
      );
    }

    confirmationResult = await signInWithPhoneNumber(
      auth,
      phone,
      recaptcha
    );

    toast('OTP sent to your mobile.');

  } catch (error) {
    console.error('OTP Error Code:', error.code);
    console.error('OTP Error Message:', error.message);

    toast(`${error.code}: ${error.message}`);

    recaptcha?.clear();
    recaptcha = null;
  }
});

// Verify OTP
$('#verifyOtpBtn')?.addEventListener('click', async () => {
  if (!confirmationResult) {
    toast('Please request an OTP first.');
    return;
  }

  try {
    const result = await confirmationResult.confirm(
      $('#otpCode').value.trim()
    );

    toast('Phone number verified. Login successful.');
    closeModal('authModal');

    // Save the authenticated user state through Firebase
    if (result.user) {
      showCustomerDashboard(result.user);
    }

    continuePendingCarEnquiry();

  } catch (error) {
    console.error(error);
    toast('OTP verification failed. Check the code and try again.');
  }
});

// ======================================
// CARS FINTECH CAREER FORM - EMAILJS
// Google Drive resume link only
// ======================================

const careerForm = $('#careerForm');

if (careerForm) {
  const careerStatus =
    $('#careerStatus', careerForm) || $('#careerStatus');

  careerForm.addEventListener('submit', async event => {
    event.preventDefault();

    const form = event.currentTarget;
    const submitButton = $('button[type="submit"]', form);

    if (!window.emailjs) {
      if (careerStatus) {
        careerStatus.textContent =
          'Email service did not load. Refresh the page and try again.';
      }

      console.error('EmailJS SDK is missing. Check index.html.');
      toast('Email service is not loaded.');
      return;
    }

    const resumeLink =
      $('input[name="resume_link"]', form)?.value.trim();

    if (!resumeLink) {
      if (careerStatus) {
        careerStatus.textContent =
          'Please enter your Google Drive resume link.';
      }
      return;
    }

    if (!/^https:\/\/(drive\.google\.com|docs\.google\.com)\//i.test(resumeLink)) {
      if (careerStatus) {
        careerStatus.textContent =
          'Please enter a valid Google Drive resume link.';
      }
      return;
    }

    if (submitButton) {
      submitButton.disabled = true;
      submitButton.textContent = 'Sending Application...';
    }

    if (careerStatus) {
      careerStatus.textContent = 'Sending your application...';
    }

    try {
      if (!window.__carsFintechEmailJsReady) {
        window.emailjs.init({
          publicKey: 'bSJRx5HcuRzMj4cFD'
        });

        window.__carsFintechEmailJsReady = true;
      }

      await window.emailjs.sendForm(
        'service_owp03pc',
        'template_cdiziyh',
        form
      );

      form.reset();

      if (careerStatus) {
        careerStatus.textContent =
          'Application submitted successfully. Thank you!';
      }

      toast('Career application sent successfully!');

    } catch (error) {
      console.error('CarsFintech Career EmailJS error:', error);

      if (careerStatus) {
        careerStatus.textContent =
          `Could not send application: ${error?.text || error?.message || 'Please check EmailJS settings.'}`;
      }

      toast('Email sending failed. Please check EmailJS settings.');

    } finally {
      if (submitButton) {
        submitButton.disabled = false;
        submitButton.textContent = 'Submit Application ↗';
      }
    }
  });

} else {
  console.warn(
    'Career form not found. Check components/careers.html and id="careerForm".'
  );
}






/* ======================================
   CARS FINTECH - LIVE CUSTOMER OFFER
====================================== */

let offerClosedForVisit = false;
let lastOfferImageUrl = '';

function loadCustomerOffer() {

  const card = document.getElementById('heroOfferCard');
  const image = document.getElementById('heroOfferImage');
  const closeBtn = document.getElementById('closeHeroOffer');

  if (!card || !image) {
    console.warn('Hero offer elements not found.');
    return;
  }

  card.classList.add('hidden');

  if (!db) {
    console.error('Firebase Firestore is not connected.');
    return;
  }

  const offerRef = doc(db, 'siteSettings', 'currentOffer');

  onSnapshot(offerRef, (offerSnap) => {

    // OFFER DELETED
    if (!offerSnap.exists()) {
      card.classList.add('hidden');
      image.removeAttribute('src');
      lastOfferImageUrl = '';
      offerClosedForVisit = false;
      return;
    }

    const offer = offerSnap.data();

    // OFFER OFF
    if (offer.active !== true || !offer.imageUrl) {
      card.classList.add('hidden');
      image.removeAttribute('src');
      lastOfferImageUrl = '';
      offerClosedForVisit = false;
      return;
    }

    // SAME IMAGE: no unnecessary reload or flicker
    if (lastOfferImageUrl === offer.imageUrl) {
      if (!offerClosedForVisit &&
          image.complete &&
          image.naturalWidth > 0) {
        card.classList.remove('hidden');
      }
      return;
    }

    // NEW IMAGE
    lastOfferImageUrl = offer.imageUrl;
    offerClosedForVisit = false;

    card.classList.add('hidden');

    image.onload = () => {
      if (
        lastOfferImageUrl === offer.imageUrl &&
        !offerClosedForVisit
      ) {
        card.classList.remove('hidden');
      }
    };

    image.onerror = () => {
      card.classList.add('hidden');
      console.error('Offer image failed to load.');
    };

    image.src = offer.imageUrl;

    if (image.complete && image.naturalWidth > 0) {
      card.classList.remove('hidden');
    }

  }, (error) => {
    console.error('Offer live update failed:', error);
    card.classList.add('hidden');
  });

  // CUSTOMER CLOSE BUTTON
  closeBtn?.addEventListener('click', () => {
    offerClosedForVisit = true;
    card.classList.add('hidden');
  });
}

loadCustomerOffer();





// GOLDEN FIREWORKS ON CLAIM OFFER CLICK

const fireworksOverlay = document.createElement('div');

fireworksOverlay.id = 'offerFireworksOverlay';

fireworksOverlay.innerHTML = `
  <img src="assets/fireworks.gif" alt="Golden Fireworks">
`;

document.body.appendChild(fireworksOverlay);

document.addEventListener('click', function (e) {
  const claimButton = e.target.closest('.claim-offer-btn');

  if (!claimButton) return;

  fireworksOverlay.classList.remove('show');

  // Restart GIF animation
  const gif = fireworksOverlay.querySelector('img');
  gif.src = 'assets/fireworks.gif?t=' + Date.now();

  void fireworksOverlay.offsetWidth;

  fireworksOverlay.classList.add('show');

  clearTimeout(window.offerFireworksTimer);

  window.offerFireworksTimer = setTimeout(() => {
    fireworksOverlay.classList.remove('show');
  }, 3500);

});
