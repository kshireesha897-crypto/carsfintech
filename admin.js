
import { firebaseConfig } from './firebase-config.js';

import {
  initializeApp
} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';

import {
  getAuth,
  signInWithEmailAndPassword,
  onAuthStateChanged,
  signOut
} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js';

import {
  getFirestore,
  collection,
  getDocs,
  query,
  orderBy,
  doc,
  updateDoc,
  deleteDoc,
  addDoc,
  serverTimestamp,
  getDoc,
  setDoc
} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';

// ========================================
// INITIALIZATION
// ========================================

const ADMIN_UID = 'i2JafBMbyWX2dM9CjfteTjJR3Gu1';

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// SELECTORS MUST BE DEFINED BEFORE USING $
const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];

let ads = [];
let activeStatus = 'all';
let editingCarId = null;
let registeredUsers = [];
let currentOfferData = null;

// ========================================
// OFFER ELEMENTS
// ========================================

const offerImageInput = $('#offerImage');
const offerPreview = $('#offerPreview');
const offerMessage = $('#offerMessage');
const currentOfferBox = $('#currentOffer');

const uploadOfferBtn = $('#uploadOfferBtn');
const saveOfferBtn = $('#saveOfferBtn');
const updateOfferBtn = $('#updateOfferBtn');
const toggleOfferBtn = $('#toggleOfferBtn');
const deleteOfferBtn = $('#deleteOfferBtn');

const offerRef = doc(db, 'siteSettings', 'currentOffer');

let pendingOfferImageUrl = '';
let selectedOfferFile = null;

const loginScreen = $('#loginScreen');
const adminApp = $('#adminApp');

// ========================================
// TOAST
// ========================================

function toast(message) {
  const el = $('#toast');

  if (!el) {
    console.log(message);
    return;
  }

  el.textContent = message;
  el.style.display = 'block';

  clearTimeout(toast.timer);

  toast.timer = setTimeout(() => {
    el.style.display = 'none';
  }, 3500);
}

// ========================================
// CONNECTION STATUS
// ========================================

function setConnection(online) {
  const el = $('#connectionState');

  if (!el) return;

  el.classList.toggle('online', online);
  el.innerHTML = `<i></i> ${online ? 'Connected' : 'Offline'}`;
}

// ========================================
// SHOW ADMIN / LOGIN
// ========================================

function showApp(user) {
  loginScreen?.classList.add('hidden');
  adminApp?.classList.remove('hidden');

  const identity = $('#adminIdentity');

  if (identity) {
    identity.textContent = user.email || 'Administrator';
  }

  setConnection(true);

  loadAds();
  loadOffer();
}

function showLogin() {
  adminApp?.classList.add('hidden');
  loginScreen?.classList.remove('hidden');
}

// ========================================
// ADMIN LOGIN
// ========================================

$('#adminLoginForm')?.addEventListener('submit', async e => {
  e.preventDefault();

  const errorBox = $('#loginError');

  if (errorBox) errorBox.textContent = '';

  const btn = $('button[type="submit"]', e.currentTarget);

  if (btn) btn.disabled = true;

  try {
    const result = await signInWithEmailAndPassword(
      auth,
      $('#adminEmail')?.value.trim(),
      $('#adminPassword')?.value
    );

    if (
      ADMIN_UID === 'REPLACE_WITH_ADMIN_FIREBASE_UID' ||
      result.user.uid !== ADMIN_UID
    ) {
      await signOut(auth);

      throw new Error('This account is not authorized as an admin.');
    }

    showApp(result.user);

  } catch (err) {
    if (errorBox) errorBox.textContent = err.message;

  } finally {
    if (btn) btn.disabled = false;
  }
});

// ========================================
// AUTH STATE
// ========================================

onAuthStateChanged(auth, user => {
  if (
    user &&
    ADMIN_UID !== 'REPLACE_WITH_ADMIN_FIREBASE_UID' &&
    user.uid === ADMIN_UID
  ) {
    showApp(user);

  } else if (user) {
    signOut(auth);
    showLogin();

  } else {
    showLogin();
  }
});

$('#logoutBtn')?.addEventListener('click', () => signOut(auth));

// ========================================
// HELPERS
// ========================================

function statusCount(status) {
  if (status === 'live') {
    return ads.filter(a =>
      a.status === 'live' || a.status === 'approved'
    ).length;
  }

  return ads.filter(a => a.status === status).length;
}

function money(v) {
  return v == null || v === ''
    ? '—'
    : `₹${Number(v).toLocaleString('en-IN')} Lakh`;
}

function esc(v = '') {
  return String(v).replace(/[&<>"']/g, c => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[c]));
}

// ========================================
// UPDATE COUNTS
// ========================================

function updateCounts() {
  const total = ads.length;

  const values = {
    '#statTotal': total,
    '#statPending': statusCount('pending'),
    '#statLive': statusCount('live'),
    '#statSold': statusCount('sold'),
    '#pendingCount': statusCount('pending'),
    '#adsTotalLabel': `${total} ads`,
    '#countAll': total,
    '#countPending': statusCount('pending'),
    '#countLive': statusCount('live'),
    '#countRejected': statusCount('rejected'),
    '#countSold': statusCount('sold'),
    '#countDraft': statusCount('draft')
  };

  Object.entries(values).forEach(([selector, value]) => {
    const el = $(selector);

    if (el) el.textContent = value;
  });
}

// ========================================
// RECENT ADS
// ========================================

function renderRecent() {
  const box = $('#recentAds');

  if (!box) return;

  const recent = [...ads]
    .sort((a, b) =>
      (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0)
    )
    .slice(0, 4);

  box.innerHTML = recent.length
    ? recent.map(a => `
      <div class="recent-row">
        <img src="${esc(a.image || 'assets/car1.png')}" alt="">
        <div class="recent-info">
          <b>${esc(a.year)} ${esc(a.make)} ${esc(a.model)}</b>
          <small>
            ${money(a.price)} ·
            ${esc(a.location || 'Location not added')}
          </small>
        </div>
        <span class="status-pill ${esc(a.status)}">
          ${esc(a.status)}
        </span>
      </div>
    `).join('')
    : '<div class="empty-state">No listings yet. Add your first car listing.</div>';
}

// ========================================
// RENDER ADS
// ========================================

function renderAds() {
  const box = $('#adsList');

  if (!box) return;

  const search = $('#searchAds')?.value.trim().toLowerCase() || '';

  const filtered = ads.filter(a =>
    (activeStatus === 'all' || a.status === activeStatus) &&
    [a.make, a.model, a.seller, a.phone, a.id]
      .join(' ')
      .toLowerCase()
      .includes(search)
  );

  box.innerHTML = filtered.length
    ? filtered.map(a => {

      const title = `${a.year || ''} ${a.make || ''} ${a.model || ''}`;

      const actions = a.status === 'pending'
        ? `
          <button class="action-btn approve"
            data-action="approve" data-id="${a.id}">
            <i class="fa-solid fa-check"></i> Approve
          </button>
          <button class="action-btn reject"
            data-action="reject" data-id="${a.id}">
            Reject
          </button>
        `
        : a.status === 'live' || a.status === 'approved'
          ? `
            <button class="action-btn"
              data-action="sold" data-id="${a.id}">
              <i class="fa-solid fa-tag"></i> Mark sold
            </button>
            <button class="action-btn reject"
              data-action="reject" data-id="${a.id}">
              Reject
            </button>
          `
          : a.status === 'rejected'
            ? `
              <button class="action-btn approve"
                data-action="approve" data-id="${a.id}">
                Approve
              </button>
            `
            : a.status === 'sold'
              ? `
                <button class="action-btn"
                  data-action="live" data-id="${a.id}">
                  Move to live
                </button>
              `
              : '';

      return `
        <article class="ad-card">

          <img class="ad-image"
            src="${esc(a.image || 'assets/car1.png')}"
            alt="${esc(title)}">

          <div class="ad-main">

            <h3>
              ${esc(title)}
              <span style="color:#89938d;font-size:13px">
                #${esc(a.shortId || a.id.slice(0, 6))}
              </span>
            </h3>

            <div class="ad-meta">
              ${money(a.price)}
              ${a.finalPrice ? ` (final ${money(a.finalPrice)})` : ''}
              · ${Number(a.km || 0).toLocaleString('en-IN')} km
              · ${esc(a.location || '')}
              · Seller: ${esc(a.seller || '')}
              · ${esc(a.phone || '')}
            </div>

            <div class="ad-buttons">

              ${actions}

              <button class="action-btn approve"
                data-action="edit" data-id="${a.id}">
                <i class="fa-solid fa-pen"></i> Edit
              </button>

              <button class="action-btn reject"
                data-action="delete" data-id="${a.id}">
                <i class="fa-solid fa-trash"></i> Delete
              </button>

              <button class="action-btn"
                data-action="open" data-id="${a.id}">
                <i class="fa-solid fa-eye"></i> View
              </button>

            </div>

          </div>

          <span class="status-pill ${esc(a.status)}">
            ${esc(a.status === 'pending' ? 'Pending Review' : a.status)}
          </span>

        </article>
      `;
    }).join('')
    : '<div class="panel-card empty-state">No ads found for this filter.</div>';
}

// ========================================
// LOAD ADS
// ========================================

async function loadAds() {
  try {
    const snap = await getDocs(
      query(collection(db, 'cars'), orderBy('createdAt', 'desc'))
    );

    ads = snap.docs.map(d => ({
      id: d.id,
      ...d.data()
    }));

    updateCounts();
    renderRecent();
    renderAds();
    setConnection(true);

  } catch (err) {
    setConnection(false);

    const box = $('#adsList');

    if (box) {
      box.innerHTML = `
        <div class="panel-card empty-state">
          Could not load listings. ${esc(err.message)}
          <br>Check Firestore setup and security rules.
        </div>
      `;
    }

    console.error('Ads loading error:', err);
  }
}

// ========================================
// REGISTERED USERS
// ========================================

function formatUserDate(value) {
  if (!value) return '—';

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? '—'
    : date.toLocaleString('en-IN');
}

async function loadUsers() {
  const list = $('#usersList');
  const total = $('#usersTotal');

  if (!list || !total) return;

  list.innerHTML = `
    <tr>
      <td colspan="5" style="padding:15px">Loading users...</td>
    </tr>
  `;

  try {
    const currentUser = auth.currentUser;

    if (!currentUser) {
      throw new Error('Please login again.');
    }

    const token = await currentUser.getIdToken();

    const response = await fetch(
      'http://127.0.0.1:8000/api/admin/users',
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`
        }
      }
    );

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.detail || 'Unable to load users.');
    }

    registeredUsers = result.users || [];

    total.textContent =
      `${result.total ?? registeredUsers.length} registered accounts`;

    list.innerHTML = registeredUsers.length
      ? registeredUsers.map(user => `
          <tr>
            <td style="padding:12px">${esc(user.name || '—')}</td>
            <td style="padding:12px">${esc(user.email || '—')}</td>
            <td style="padding:12px">${esc(user.phone || '—')}</td>
            <td style="padding:12px">${esc(formatUserDate(user.createdAt))}</td>
            <td style="padding:12px">${esc(formatUserDate(user.lastSignIn))}</td>
          </tr>
        `).join('')
      : `
          <tr>
            <td colspan="5" style="padding:15px">
              No registered users found.
            </td>
          </tr>
        `;

  } catch (error) {
    console.error('Users loading error:', error);

    total.textContent = 'Could not load users';

    list.innerHTML = `
      <tr>
        <td colspan="5" style="padding:15px">
          ${esc(error.message)}
        </td>
      </tr>
    `;
  }
}

// ========================================
// CHANGE CAR STATUS
// ========================================

async function changeStatus(id, status) {
  try {
    await updateDoc(doc(db, 'cars', id), {
      status,
      updatedAt: serverTimestamp()
    });

    toast(`Listing moved to ${status}.`);

    await loadAds();

  } catch (err) {
    toast(`Update failed: ${err.message}`);
  }
}

// ========================================
// ADS BUTTON ACTIONS
// ========================================

$('#adsList')?.addEventListener('click', async e => {

  const b = e.target.closest('[data-action]');

  if (!b) return;

  const a = ads.find(x => x.id === b.dataset.id);

  if (!a) return;

  const action = b.dataset.action;

  if (action === 'edit') {
    openCarModal(a);
    return;
  }

  if (action === 'delete') {

    const yes = confirm(
      `Are you sure you want to permanently delete ${a.year} ${a.make} ${a.model}?`
    );

    if (!yes) return;

    b.disabled = true;

    try {
      await deleteDoc(doc(db, 'cars', a.id));

      toast('Car deleted successfully!');

      await loadAds();

    } catch (err) {
      console.error('Delete error:', err);
      toast(`Delete failed: ${err.message}`);
      b.disabled = false;
    }

    return;
  }

  if (action === 'open') {
    alert(
      `${a.year} ${a.make} ${a.model}\n` +
      `Price: ${money(a.price)}\n` +
      `Final price: ${money(a.finalPrice)}\n` +
      `KM: ${a.km}\nFuel: ${a.fuel}\n` +
      `Transmission: ${a.transmission}\n` +
      `Location: ${a.location}\n` +
      `Seller: ${a.seller} (${a.phone})\n\n` +
      `${a.description || ''}`
    );

    return;
  }

  const next = {
    approve: 'approved',
    reject: 'rejected',
    sold: 'sold',
    live: 'approved'
  }[action];

  if (next && confirm(`Change this listing status to ${next}?`)) {
    await changeStatus(a.id, next);
  }
});

// ========================================
// SEARCH AND FILTERS
// ========================================

$('#searchAds')?.addEventListener('input', renderAds);

$('#statusTabs')?.addEventListener('click', e => {
  const b = e.target.closest('[data-status]');

  if (!b) return;

  activeStatus = b.dataset.status;

  $$('.status-tab').forEach(x => {
    x.classList.toggle('active', x === b);
  });

  renderAds();
});

$('#refreshBtn')?.addEventListener('click', loadAds);

// ========================================
// NAVIGATION
// ========================================

function navigate(page) {
  $$('.page-section').forEach(x => x.classList.add('hidden'));

  $('#page-' + page)?.classList.remove('hidden');

  $$('.nav-item').forEach(x => {
    x.classList.toggle('active', x.dataset.page === page);
  });

  const labels = {
    dashboard: 'Dashboard',
    ads: 'Ads',
    offers: 'Manage Offers',
    enquiries: 'Enquiries',
    services: 'Service requests',
    users: 'Users',
    master: 'Master data',
    activity: 'Activity',
    password: 'Password log',
    app: 'App download',
    backups: 'Backups'
  };

  const title = $('#pageTitle');

  if (title) title.textContent = labels[page] || 'Dashboard';

  if (page === 'users') loadUsers();

  if (page === 'offers') loadOffer();

  $('#sidebar')?.classList.remove('open');
}

$$('.nav-item').forEach(b => {
  b.addEventListener('click', () => navigate(b.dataset.page));
});

$$('[data-goto]').forEach(b => {
  b.addEventListener('click', () => navigate(b.dataset.goto));
});

$('#mobileMenu')?.addEventListener('click', () => {
  $('#sidebar')?.classList.toggle('open');
});

$('#sideClose')?.addEventListener('click', () => {
  $('#sidebar')?.classList.remove('open');
});

$('#refreshUsersBtn')?.addEventListener('click', loadUsers);

// ========================================
// COMPRESS CAR PHOTOS
// ========================================

async function compressCarPhoto(file) {
  const bitmap = await createImageBitmap(file);

  const maxSize = 1600;

  const scale = Math.min(
    1,
    maxSize / Math.max(bitmap.width, bitmap.height)
  );

  const canvas = document.createElement('canvas');

  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));

  const ctx = canvas.getContext('2d');

  if (!ctx) {
    bitmap.close();
    throw new Error('Could not prepare the photo for upload.');
  }

  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  const blob = await new Promise((resolve, reject) => {
    canvas.toBlob(
      result => result
        ? resolve(result)
        : reject(new Error('Photo compression failed')),
      'image/jpeg',
      0.78
    );
  });

  return new File(
    [blob],
    file.name.replace(/\.[^.]+$/, '') + '.jpg',
    { type: 'image/jpeg' }
  );
}

// ========================================
// CAR MODAL
// ========================================

const modal = $('#carModal');

function openCarModal(car = null) {
  const form = $('#carForm');

  if (!form || !modal) return;

  form.reset();

  editingCarId = car ? car.id : null;

  modal.classList.remove('hidden');

  const message = $('#carFormMessage');

  if (message) message.textContent = '';

  const photos = $('#carPhotos');

  if (photos) photos.required = !car;

  if (car) {

    [
      'make',
      'model',
      'year',
      'fuel',
      'transmission',
      'km',
      'price',
      'finalPrice',
      'location',
      'seller',
      'phone',
      'description'
    ].forEach(name => {
      if (form.elements[name]) {
        form.elements[name].value = car[name] ?? '';
      }
    });

    const heading = $('.modal-title h2');

    if (heading) heading.textContent = 'Edit car listing';

    const saveBtn = $('#saveCarBtn');

    if (saveBtn) {
      saveBtn.innerHTML =
        '<i class="fa-solid fa-floppy-disk"></i> Update car';
    }

    if (message) {
      message.textContent =
        'Select new photos only if you want to replace existing photos.';
    }

  } else {

    const heading = $('.modal-title h2');

    if (heading) heading.textContent = 'Add car listing';

    const saveBtn = $('#saveCarBtn');

    if (saveBtn) {
      saveBtn.innerHTML =
        '<i class="fa-solid fa-cloud-arrow-up"></i> Submit for review';
    }
  }
}

function closeCarModal() {
  modal?.classList.add('hidden');

  $('#carForm')?.reset();

  const photos = $('#carPhotos');

  if (photos) photos.required = true;

  editingCarId = null;

  const heading = $('.modal-title h2');

  if (heading) heading.textContent = 'Add car listing';

  const saveBtn = $('#saveCarBtn');

  if (saveBtn) {
    saveBtn.innerHTML =
      '<i class="fa-solid fa-cloud-arrow-up"></i> Submit for review';
  }
}

['addCarTop', 'addCarBtn', 'quickAdd'].forEach(id => {
  $('#' + id)?.addEventListener('click', () => openCarModal());
});

$('#closeCarModal')?.addEventListener('click', closeCarModal);
$('#cancelCar')?.addEventListener('click', closeCarModal);

// ========================================
// CAR FORM SUBMIT
// ========================================

$('#carForm')?.addEventListener('submit', async e => {

  e.preventDefault();

  const form = e.currentTarget;
  const data = new FormData(form);
  const files = [...($('#carPhotos')?.files || [])];

  const btn = $('#saveCarBtn');
  const msg = $('#carFormMessage');

  const existingCar = editingCarId
    ? ads.find(a => a.id === editingCarId)
    : null;

  if (editingCarId && !existingCar) {
    if (msg) msg.textContent = 'Car listing not found. Please refresh and try again.';
    return;
  }

  if (files.length === 0 && !editingCarId) {
    if (msg) msg.textContent = 'Please select at least one car photo.';
    return;
  }

  if (
    files.length > 8 ||
    files.some(f => f.size > 5 * 1024 * 1024)
  ) {
    if (msg) {
      msg.textContent = 'Choose up to 8 images, each smaller than 5 MB.';
    }
    return;
  }

  if (btn) {
    btn.disabled = true;
    btn.innerHTML =
      '<i class="fa-solid fa-spinner fa-spin"></i> Processing...';
  }

  try {

    const imageUrls = new Array(files.length);

    let nextIndex = 0;
    let completed = 0;

    async function uploadWorker() {

      while (true) {

        const i = nextIndex++;

        if (i >= files.length) return;

        if (msg) {
          msg.textContent =
            `Compressing photo ${i + 1} of ${files.length}...`;
        }

        const compressedFile = await compressCarPhoto(files[i]);

        if (msg) {
          msg.textContent =
            `Uploading photo ${i + 1} of ${files.length}...`;
        }

        const cloudForm = new FormData();

        cloudForm.append('file', compressedFile);
        cloudForm.append('upload_preset', 'carsfintech_cars');

        const response = await fetch(
          'https://api.cloudinary.com/v1_1/sqdsiu2t/image/upload',
          {
            method: 'POST',
            body: cloudForm
          }
        );

        const result = await response.json();

        if (!response.ok || !result.secure_url) {
          throw new Error(
            result.error?.message || 'Image upload failed.'
          );
        }

        imageUrls[i] = result.secure_url;

        completed++;

        if (msg) {
          msg.textContent =
            `Uploaded ${completed} of ${files.length} photos...`;
        }
      }
    }

    if (files.length > 0) {
      await Promise.all(
        Array.from(
          { length: Math.min(3, files.length) },
          () => uploadWorker()
        )
      );
    }

    const finalImages = files.length > 0
      ? imageUrls
      : (
          existingCar?.images ||
          (existingCar?.image ? [existingCar.image] : [])
        );

    const payload = {
      make: String(data.get('make') || '').trim(),
      model: String(data.get('model') || '').trim(),
      year: Number(data.get('year')),

      fuel: data.get('fuel'),
      transmission: data.get('transmission'),

      km: Number(data.get('km')),
      price: Number(data.get('price')),

      finalPrice: data.get('finalPrice')
        ? Number(data.get('finalPrice'))
        : null,

      location: String(data.get('location') || '').trim(),
      seller: String(data.get('seller') || '').trim(),
      phone: String(data.get('phone') || '').trim(),

      description: String(data.get('description') || '').trim(),

      images: finalImages,
      image: finalImages[0] || '',

      updatedAt: serverTimestamp()
    };

    if (editingCarId) {

      if (msg) msg.textContent = 'Updating car details...';

      await updateDoc(
        doc(db, 'cars', editingCarId),
        payload
      );

      toast('Car details updated successfully!');

    } else {

      if (msg) msg.textContent = 'Saving car listing...';

      await addDoc(collection(db, 'cars'), {
        ...payload,
        status: 'pending',
        createdAt: serverTimestamp(),
        createdBy: auth.currentUser?.uid || ''
      });

      toast('Car listing submitted successfully!');
    }

    closeCarModal();

    await loadAds();

    navigate('ads');

  } catch (err) {

    console.error('Car save error:', err);

    if (msg) {
      msg.textContent = `Could not save listing: ${err.message}`;
    }

  } finally {

    if (btn) {
      btn.disabled = false;

      btn.innerHTML = editingCarId
        ? '<i class="fa-solid fa-floppy-disk"></i> Update car'
        : '<i class="fa-solid fa-cloud-arrow-up"></i> Submit for review';
    }
  }
});

// ========================================
// MANAGE OFFERS
// FIVE SEPARATE BUTTONS
// ========================================

function showOfferMessage(message) {
  if (offerMessage) {
    offerMessage.textContent = message;
  }
}

// LOAD CURRENT OFFER

async function loadOffer() {
  if (!currentOfferBox) return;

  currentOfferBox.textContent = 'Loading offer...';

  try {
    const snap = await getDoc(offerRef);

    currentOfferData = snap.exists()
      ? snap.data()
      : null;

    pendingOfferImageUrl = '';
    selectedOfferFile = null;

    renderCurrentOffer();

  } catch (error) {
    console.error('Offer loading error:', error);

    showOfferMessage(
      'Could not load offer: ' + error.message
    );
  }
}

// RENDER CURRENT OFFER

function renderCurrentOffer() {
  if (!currentOfferBox) return;

  if (!currentOfferData?.imageUrl) {
    currentOfferBox.textContent = 'No offer uploaded yet.';

    if (toggleOfferBtn) {
      toggleOfferBtn.textContent = 'Offer OFF';
    }

    return;
  }

  const active = currentOfferData.active === true;

  currentOfferBox.innerHTML = `
    <div style="max-width:420px">

      <img
        src="${esc(currentOfferData.imageUrl)}"
        alt="Current offer"
        style="width:100%;border-radius:12px;display:block"
      >

      <p>Status:
        <strong style="color:${active ? 'green' : 'red'}">
          ${active ? 'ON - Active' : 'OFF - Inactive'}
        </strong>
      </p>

      <p style="font-size:13px;color:#777">
        Customers ${active ? 'can' : 'cannot'} see this offer.
      </p>

    </div>
  `;

  if (toggleOfferBtn) {
    toggleOfferBtn.textContent = active ? 'Turn OFF' : 'Turn ON';
  }
}

// IMAGE SELECT + PREVIEW

offerImageInput?.addEventListener('change', () => {

  const file = offerImageInput.files?.[0];

  selectedOfferFile = null;
  pendingOfferImageUrl = '';

  if (offerPreview) {
    offerPreview.innerHTML = '';
  }

  if (!file) return;

  if (!file.type.startsWith('image/')) {
    showOfferMessage('Please select a valid image.');
    offerImageInput.value = '';
    return;
  }

  if (file.size > 5 * 1024 * 1024) {
    showOfferMessage('Image must be smaller than 5 MB.');
    offerImageInput.value = '';
    return;
  }

  selectedOfferFile = file;

  const previewUrl = URL.createObjectURL(file);

  if (offerPreview) {
    offerPreview.innerHTML = `
      <p><strong>Image Preview</strong></p>

      <img
        src="${previewUrl}"
        alt="Offer preview"
        style="width:100%;border-radius:12px;display:block"
      >
    `;
  }

  showOfferMessage('Image selected. Click Upload Image.');
});

// CLOUDINARY UPLOAD HELPER

async function uploadSelectedOfferImage() {

  if (!selectedOfferFile) {
    throw new Error('Please select an image first.');
  }

  const cloudForm = new FormData();

  cloudForm.append('file', selectedOfferFile);
  cloudForm.append('upload_preset', 'carsfintech_cars');

  const response = await fetch(
    'https://api.cloudinary.com/v1_1/sqdsiu2t/image/upload',
    {
      method: 'POST',
      body: cloudForm
    }
  );

  const result = await response.json();

  if (!response.ok || !result.secure_url) {
    throw new Error(
      result.error?.message || 'Cloudinary upload failed.'
    );
  }

  return result.secure_url;
}

// 1. UPLOAD IMAGE

uploadOfferBtn?.addEventListener('click', async () => {

  if (!selectedOfferFile) {
    showOfferMessage('Please select an image first.');
    return;
  }

  uploadOfferBtn.disabled = true;

  showOfferMessage('Uploading image to Cloudinary...');

  try {

    pendingOfferImageUrl = await uploadSelectedOfferImage();

    showOfferMessage(
      'Image uploaded successfully. Now click Save Offer.'
    );

    toast('Offer image uploaded!');

  } catch (error) {

    console.error('Offer upload error:', error);

    showOfferMessage(
      'Upload failed: ' + error.message
    );

  } finally {
    uploadOfferBtn.disabled = false;
  }
});

// 2. SAVE OFFER

saveOfferBtn?.addEventListener('click', async () => {

  const imageUrl =
    pendingOfferImageUrl || currentOfferData?.imageUrl;

  if (!imageUrl) {
    showOfferMessage(
      'First select an image and click Upload Image.'
    );
    return;
  }

  saveOfferBtn.disabled = true;

  showOfferMessage('Saving offer...');

  try {

    await setDoc(offerRef, {
      imageUrl,
      active: true,
      updatedAt: serverTimestamp(),
      updatedBy: auth.currentUser?.uid || ''
    });

    currentOfferData = {
      imageUrl,
      active: true
    };

    pendingOfferImageUrl = '';
    selectedOfferFile = null;

    renderCurrentOffer();

    if (offerImageInput) offerImageInput.value = '';
    if (offerPreview) offerPreview.innerHTML = '';

    showOfferMessage('Offer saved and activated successfully!');

    toast('Offer saved successfully!');

  } catch (error) {

    console.error('Offer save error:', error);

    showOfferMessage(
      'Save failed: ' + error.message
    );

  } finally {
    saveOfferBtn.disabled = false;
  }
});

// 3. UPDATE IMAGE

updateOfferBtn?.addEventListener('click', async () => {

  if (!currentOfferData?.imageUrl) {
    showOfferMessage(
      'No existing offer. Upload and save a new offer first.'
    );
    return;
  }

  if (!selectedOfferFile && !pendingOfferImageUrl) {
    showOfferMessage('Please select a new image first.');
    return;
  }

  updateOfferBtn.disabled = true;

  showOfferMessage('Updating offer image...');

  try {

    const imageUrl =
      pendingOfferImageUrl || await uploadSelectedOfferImage();

    const active = currentOfferData.active === true;

    await setDoc(offerRef, {
      imageUrl,
      active,
      updatedAt: serverTimestamp(),
      updatedBy: auth.currentUser?.uid || ''
    }, { merge: true });

    currentOfferData = {
      ...currentOfferData,
      imageUrl,
      active
    };

    pendingOfferImageUrl = '';
    selectedOfferFile = null;

    renderCurrentOffer();

    if (offerImageInput) offerImageInput.value = '';
    if (offerPreview) offerPreview.innerHTML = '';

    showOfferMessage('Offer image updated successfully!');

    toast('Offer image updated!');

  } catch (error) {

    console.error('Offer update error:', error);

    showOfferMessage(
      'Update failed: ' + error.message
    );

  } finally {
    updateOfferBtn.disabled = false;
  }
});

// 4. TURN OFFER ON / OFF

toggleOfferBtn?.addEventListener('click', async () => {

  if (!currentOfferData?.imageUrl) {
    showOfferMessage(
      'No offer available to turn ON or OFF.'
    );
    return;
  }

  toggleOfferBtn.disabled = true;

  showOfferMessage('Updating offer status...');

  try {

    const newStatus = currentOfferData.active !== true;

    await setDoc(offerRef, {
      active: newStatus,
      updatedAt: serverTimestamp(),
      updatedBy: auth.currentUser?.uid || ''
    }, { merge: true });

    currentOfferData.active = newStatus;

    renderCurrentOffer();

    showOfferMessage(
      newStatus ? 'Offer turned ON!' : 'Offer turned OFF!'
    );

    toast(
      newStatus ? 'Offer activated!' : 'Offer deactivated!'
    );

  } catch (error) {

    console.error('Offer status error:', error);

    showOfferMessage(
      'Status update failed: ' + error.message
    );

  } finally {
    toggleOfferBtn.disabled = false;
  }
});

// 5. DELETE OFFER

deleteOfferBtn?.addEventListener('click', async () => {

  if (!currentOfferData?.imageUrl) {
    showOfferMessage('No offer available to delete.');
    return;
  }

  const confirmed = confirm(
    'Are you sure you want to delete this offer?'
  );

  if (!confirmed) return;

  deleteOfferBtn.disabled = true;

  showOfferMessage('Deleting offer...');

  try {

    await deleteDoc(offerRef);

    currentOfferData = null;
    pendingOfferImageUrl = '';
    selectedOfferFile = null;

    if (offerImageInput) offerImageInput.value = '';
    if (offerPreview) offerPreview.innerHTML = '';

    renderCurrentOffer();

    showOfferMessage('Offer deleted successfully!');

    toast('Offer deleted successfully!');

  } catch (error) {

    console.error('Offer delete error:', error);

    showOfferMessage(
      'Delete failed: ' + error.message
    );

  } finally {
    deleteOfferBtn.disabled = false;
  }
});

// ========================================
// END OF ADMIN.JS
// ========================================
