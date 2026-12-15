CARS FINTECH WEBSITE — SEPARATE FILE PACKAGE

Folder structure:
- index.html
- css/style.css
- js/app.js
- js/firebase-config.js
- components/header.html
- components/hero.html
- components/cars.html
- components/car-finance.html
- components/other-loans.html
- components/careers.html
- components/about-contact.html
- components/footer.html
- assets/ (uploaded car images and CarsFintech logo)

DESIGN AND NAVIGATION
- Existing CarsFintech green, white and gold styling is retained.
- Exact requested header order: Home, About Us, Car Finance, Other Loans, Buy & Sell Cars, Contact Us, Login / Sign Up.
- Dropdowns open on click and submenu items navigate to their own service sections.
- Sticky header, scroll shadow, responsive mobile hamburger and mobile dropdowns.
- Hero uses the supplied car photos in an automatic image slideshow with subtle animated background glow.
- Existing sample car cards, search filters, contact panel and WhatsApp enquiry flow are retained/adapted.

CAREERS EMAIL + RESUME
- Career form posts to carsfintech@gmail.com using FormSubmit and includes a resume file attachment field.
- On first use, FormSubmit may send an activation email to carsfintech@gmail.com. Open that email and activate the form before accepting applications.
- Resume accepts PDF, DOC or DOCX. Keep file size within FormSubmit's supported limit (the form labels 10 MB).
- Test a submission before publishing the website.

FIREBASE AUTHENTICATION
- Login, registration, forgot password and phone OTP UI are included.
- Real Firebase Authentication requires your Firebase Web App config in js/firebase-config.js. The uploaded index.html and README did not include Firebase project keys, so placeholders are used rather than invented credentials.
- In Firebase Console, enable Email/Password and Phone providers under Authentication > Sign-in method.
- For phone OTP, configure the authorized domain and test reCAPTCHA/SMS settings in Firebase.
- Never put Firebase service-account private keys in browser code.

RUN LOCALLY
Because the page loads HTML components with fetch(), do not open index.html directly as a file. Run a local server from this folder:
  python -m http.server 8000
Then open:
  http://localhost:8000

IMPORTANT
- Car cards are illustrative sample listings and prices, not confirmed live inventory.
- Loan eligibility, interest rates and approval depend on lender policies.
- This package is not deployed to the live domain.


ADMIN DASHBOARD
- Open admin.html to access the new admin panel.
- Complete Firebase setup in FIREBASE_ADMIN_SETUP.txt before using it.
- Replace the admin UID placeholder in js/admin.js, firestore.rules and storage.rules.
- The dashboard uses Firebase Authentication, Firestore and Storage for car listing submissions and status changes.
