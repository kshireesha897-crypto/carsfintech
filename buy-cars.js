
import { firebaseConfig } from './firebase-config.js';

import {
  initializeApp,
  getApps,
  getApp
} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';

import {
  getFirestore,
  collection,
  onSnapshot,
  query,
  where,
  orderBy
} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';

// FIREBASE CONNECTION
const app = getApps().length
  ? getApp()
  : initializeApp(firebaseConfig);

const db = getFirestore(app);

const carGrid = document.getElementById('carGrid');

// LOAD APPROVED CARS IN REAL TIME
function loadBuyCars() {
  if (!carGrid) return;

  carGrid.innerHTML = '<p>Loading available cars...</p>';

  const carsQuery = query(
    collection(db, 'cars'),
    where('status', 'in', ['approved', 'live']),
    orderBy('createdAt', 'desc')
  );

  // Automatically updates when admin approves a car
  onSnapshot(carsQuery, (snapshot) => {

    carGrid.innerHTML = '';

    if (snapshot.empty) {
      carGrid.innerHTML =
        '<p>No approved cars available right now.</p>';
      return;
    }

    snapshot.forEach((carDoc) => {

      const car = carDoc.data();

      const photos = Array.isArray(car.images) && car.images.length
        ? car.images.filter(Boolean)
        : car.image
          ? [car.image]
          : [];

      // CAR CARD
      const card = document.createElement('article');
      card.className = 'car-card';

      // PHOTO SLIDER
      const photoFrame = document.createElement('div');
      photoFrame.className = 'car-photo-slider';

      const img = document.createElement('img');
      img.src = photos[0] || 'assets/car4.webp';
      img.alt = `${car.make || ''} ${car.model || ''}`;
      img.loading = 'lazy';

      img.onerror = () => {
        img.onerror = null;
        img.src = 'assets/car4.webp';
      };

      let photoIndex = 0;

      function showPhoto(index) {
        if (!photos.length) return;

        photoIndex = (index + photos.length) % photos.length;
        img.src = photos[photoIndex];
      }

      // PHOTO NAVIGATION
      if (photos.length > 1) {

        const prev = document.createElement('button');
        prev.className = 'photo-arrow prev';
        prev.type = 'button';
        prev.textContent = '‹';
        prev.setAttribute('aria-label', 'Previous car photo');

        const next = document.createElement('button');
        next.className = 'photo-arrow next';
        next.type = 'button';
        next.textContent = '›';
        next.setAttribute('aria-label', 'Next car photo');

        const counter = document.createElement('span');
        counter.className = 'photo-counter';
        counter.textContent = `1 / ${photos.length}`;

        prev.addEventListener('click', () => {
          showPhoto(photoIndex - 1);
          counter.textContent =
            `${photoIndex + 1} / ${photos.length}`;
        });

        next.addEventListener('click', () => {
          showPhoto(photoIndex + 1);
          counter.textContent =
            `${photoIndex + 1} / ${photos.length}`;
        });

        photoFrame.append(prev, next, counter);
      }

      photoFrame.appendChild(img);

      // CAR INFORMATION
      const info = document.createElement('div');
      info.className = 'car-info';

      const tag = document.createElement('span');
      tag.className = 'tag';
      tag.textContent = 'Available';

      const heading = document.createElement('h3');
      heading.textContent =
        `${car.make || ''} ${car.model || ''}`.trim();

      const meta = document.createElement('div');
      meta.className = 'meta';

      meta.textContent =
        `${car.year || ''} · ${car.fuel || ''} · ${car.transmission || ''} · ${Number(car.km || 0).toLocaleString('en-IN')} km`;

      // PRICE AND BUTTON
      const bottom = document.createElement('div');
      bottom.className = 'car-bottom';

      const price = document.createElement('span');
      price.className = 'price';

      price.textContent =
        `₹${Number(car.price || 0).toLocaleString('en-IN')}`;

      const button = document.createElement('button');
      button.className = 'btn primary enquire';
      button.type = 'button';
      button.textContent = 'View Details';

    
    
     // LOGIN REQUIRED CAR ENQUIRY
button.addEventListener('click', () => {

  const message = `Hi CARS FINTECH,
I am interested in this car.

Car: ${car.make || ''} ${car.model || ''}
Year: ${car.year || ''}
Price: ₹${Number(car.price || 0).toLocaleString('en-IN')}

Please share more details.`;

  window.dispatchEvent(
    new CustomEvent('carsfintech:car-enquiry', {
      detail: { message }
    })
  );
});


      button.dataset.car =
        `${car.make || ''} ${car.model || ''}`.trim();

      bottom.append(price, button);

      info.append(tag, heading, meta, bottom);

      card.append(photoFrame, info);

      carGrid.appendChild(card);
    });

  }, (error) => {

    console.error('Buy cars loading error:', error);

    carGrid.innerHTML =
      '<p>Unable to load cars. Please try again later.</p>';
  });
}

// START REAL-TIME LISTENER
loadBuyCars();
