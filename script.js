/* ==========================================================================
   CoverAll Loans — Vanilla JS
   --------------------------------------------------------------------------
   Only three behaviours live here, as requested:
     1. Mobile navigation toggle (with accessible Services dropdown)
     2. Real-time EMI calculator
     3. Apply form validation + confirmation state
   ========================================================================== */
(function () {
  'use strict';

  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const formatINR = (value) => '\u20B9' + Math.round(Math.max(0, value)).toLocaleString('en-IN');

  /* ========================================================================
     1. MOBILE NAVIGATION & SERVICES DROPDOWN
     ======================================================================== */
  const navToggle = $('.nav-toggle');
  const primaryNav = $('#primary-nav');
  const dropdown = $('.has-dropdown');
  const dropdownToggle = $('.dropdown-toggle');
  const desktopQuery = window.matchMedia('(min-width: 992px)');

  function closeDropdown() {
    if (!dropdown || !dropdownToggle) return;
    dropdown.classList.remove('is-open');
    dropdownToggle.setAttribute('aria-expanded', 'false');
  }

  function closeMobileNav() {
    if (!navToggle || !primaryNav) return;
    primaryNav.classList.remove('is-open');
    navToggle.setAttribute('aria-expanded', 'false');
    navToggle.setAttribute('aria-label', 'Open navigation menu');
    document.body.classList.remove('nav-open');
    closeDropdown();
  }

  if (navToggle && primaryNav) {
    navToggle.addEventListener('click', () => {
      const isOpen = primaryNav.classList.toggle('is-open');
      navToggle.setAttribute('aria-expanded', String(isOpen));
      navToggle.setAttribute('aria-label', isOpen ? 'Close navigation menu' : 'Open navigation menu');
      document.body.classList.toggle('nav-open', isOpen);
      if (!isOpen) closeDropdown();
    });

    // Close the mobile menu after choosing a destination
    $$('a', primaryNav).forEach((link) => {
      link.addEventListener('click', closeMobileNav);
    });

    // Close when clicking outside, or with Escape
    document.addEventListener('click', (event) => {
      const target = event.target;
      if (primaryNav.classList.contains('is-open') && !primaryNav.contains(target) && !navToggle.contains(target)) {
        closeMobileNav();
      }
      if (dropdown && dropdown.classList.contains('is-open') && !dropdown.contains(target)) {
        closeDropdown();
      }
    });

    document.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape') return;
      if (dropdown && dropdown.classList.contains('is-open')) {
        closeDropdown();
        if (dropdownToggle) dropdownToggle.focus();
      }
      if (primaryNav.classList.contains('is-open')) {
        closeMobileNav();
        navToggle.focus();
      }
    });

    // If the viewport grows into desktop layout, reset the mobile panel
    const handleBreakpointChange = (event) => {
      if (event.matches) closeMobileNav();
    };
    if (typeof desktopQuery.addEventListener === 'function') {
      desktopQuery.addEventListener('change', handleBreakpointChange);
    } else if (typeof desktopQuery.addListener === 'function') {
      desktopQuery.addListener(handleBreakpointChange);
    }
  }

  if (dropdown && dropdownToggle) {
    dropdownToggle.addEventListener('click', (event) => {
      event.preventDefault();
      const isOpen = dropdown.classList.toggle('is-open');
      dropdownToggle.setAttribute('aria-expanded', String(isOpen));
    });
  }

  /* ========================================================================
     2. INTERACTIVE EMI CALCULATOR
     Formula: EMI = P × r × (1 + r)^n / ((1 + r)^n − 1)
     P = principal, r = monthly interest rate, n = tenure in months
     ======================================================================== */
  const amountSlider = $('#loan-amount');
  const rateSlider = $('#interest-rate');
  const tenureSlider = $('#loan-tenure');

  if (amountSlider && rateSlider && tenureSlider) {
    const amountOut = $('#loan-amount-out');
    const rateOut = $('#interest-rate-out');
    const tenureOut = $('#loan-tenure-out');
    const emiValue = $('#emi-value');
    const resultMeta = $('#result-meta');
    const principalValue = $('#principal-value');
    const totalInterest = $('#total-interest');
    const totalPayable = $('#total-payable');
    const principalShare = $('#principal-share');
    const interestShare = $('#interest-share');
    const principalBar = $('#principal-bar');
    const interestBar = $('#interest-bar');

    const formatRate = (value) => parseFloat(Number(value).toFixed(2)) + '%';
    const formatYears = (years) => years + (years === 1 ? ' Year' : ' Years');

    function paintSlider(slider) {
      const min = Number(slider.min);
      const max = Number(slider.max);
      const value = Number(slider.value);
      const percent = max === min ? 0 : ((value - min) / (max - min)) * 100;
      slider.style.setProperty('--fill', percent.toFixed(2) + '%');
    }

    function calculateEMI() {
      const principal = Number(amountSlider.value);
      const annualRate = Number(rateSlider.value);
      const years = Number(tenureSlider.value);
      const months = years * 12;
      const monthlyRate = annualRate / 12 / 100;

      let emi;
      if (monthlyRate === 0) {
        emi = principal / months;
      } else {
        const growth = Math.pow(1 + monthlyRate, months);
        emi = (principal * monthlyRate * growth) / (growth - 1);
      }

      const total = emi * months;
      const interest = Math.max(0, total - principal);
      const principalPct = total > 0 ? (principal / total) * 100 : 0;
      const interestPct = 100 - principalPct;

      // Slider labels
      amountOut.textContent = formatINR(principal);
      rateOut.textContent = formatRate(annualRate);
      tenureOut.textContent = formatYears(years);

      // Headline result
      emiValue.textContent = formatINR(emi);
      resultMeta.textContent = 'for ' + formatYears(years).toLowerCase() + ' at ' + formatRate(annualRate) + ' p.a.';

      // Breakdown
      principalValue.textContent = formatINR(principal);
      totalInterest.textContent = formatINR(interest);
      totalPayable.textContent = formatINR(total);

      const roundedPrincipalPct = Math.round(principalPct);
      principalShare.textContent = roundedPrincipalPct + '%';
      interestShare.textContent = (100 - roundedPrincipalPct) + '%';
      principalBar.style.width = principalPct.toFixed(2) + '%';
      interestBar.style.width = interestPct.toFixed(2) + '%';
    }

    [amountSlider, rateSlider, tenureSlider].forEach((slider) => {
      paintSlider(slider);
      slider.addEventListener('input', () => {
        paintSlider(slider);
        calculateEMI();
      });
    });

    // Initial render in case the browser restored previous slider values
    calculateEMI();
  }

  /* ========================================================================
     3. APPLY FORM: INSTANT VALIDATION & CONFIRMATION
     ======================================================================== */
  const form = $('#loan-form');
  const successPanel = $('#form-success');

  if (form && successPanel) {
    const nameInput = $('#full-name');
    const mobileInput = $('#mobile');
    const citySelect = $('#city-state');
    const loanTypeSelect = $('#loan-type');
    const amountInput = $('#loan-amount-input');
    const consentInput = $('#consent');

    const LOAN_MIN = 25000;
    const LOAN_MAX = 100000000; // ₹1,00,00,000

    const getDigits = (value) => value.replace(/\D/g, '');
    const parseAmount = (value) => Number(getDigits(value) || 0);
    const formatAmount = (value) => {
      const digits = getDigits(value);
      return digits ? Number(digits).toLocaleString('en-IN') : '';
    };
    const scrollBehavior = () => (reducedMotion.matches ? 'auto' : 'smooth');

    const fieldDefs = [
      {
        key: 'fullName',
        input: nameInput,
        errorEl: $('#full-name-error'),
        validate(value) {
          const name = value.trim().replace(/\s+/g, ' ');
          if (!name) return 'Please enter your full name.';
          if (name.length < 3) return 'Name must be at least 3 characters.';
          if (!/^[A-Za-z][A-Za-z .'-]*$/.test(name)) return 'Please enter a valid name using letters only.';
          return '';
        }
      },
      {
        key: 'mobile',
        input: mobileInput,
        errorEl: $('#mobile-error'),
        validate(value) {
          const digits = getDigits(value);
          if (!digits) return 'Please enter your mobile number.';
          if (!/^[6-9]\d{9}$/.test(digits)) return 'Enter a valid 10-digit mobile number starting with 6, 7, 8, or 9.';
          return '';
        }
      },
      {
        key: 'cityState',
        input: citySelect,
        errorEl: $('#city-state-error'),
        validate(value) {
          return value ? '' : 'Please select your city and state.';
        }
      },
      {
        key: 'loanType',
        input: loanTypeSelect,
        errorEl: $('#loan-type-error'),
        validate(value) {
          return value ? '' : 'Please select a loan type.';
        }
      },
      {
        key: 'loanAmount',
        input: amountInput,
        errorEl: $('#loan-amount-error'),
        validate(value) {
          const amount = parseAmount(value);
          if (!getDigits(value)) return 'Please enter the loan amount you need.';
          if (amount < LOAN_MIN) return 'Minimum loan amount is \u20B925,000.';
          if (amount > LOAN_MAX) return 'For loans above \u20B91,00,00,000, please call us directly.';
          return '';
        }
      },
      {
        key: 'consent',
        input: consentInput,
        errorEl: $('#consent-error'),
        validate(_value, input) {
          return input.checked ? '' : 'Please agree to be contacted so we can process your application.';
        }
      }
    ];

    function setFieldState(def, message) {
      const wrapper = def.input.closest('.form-field');
      const hasError = Boolean(message);
      wrapper.classList.toggle('has-error', hasError);
      def.errorEl.textContent = message;
      def.input.setAttribute('aria-invalid', hasError ? 'true' : 'false');
    }

    function validateField(def) {
      const message = def.validate(def.input.value, def.input);
      setFieldState(def, message);
      return !message;
    }

    function sanitiseMobile() {
      let digits = getDigits(mobileInput.value);
      // Gracefully handle a pasted +91 / 91 country code
      if (digits.length > 10 && digits.startsWith('91')) digits = digits.slice(2);
      mobileInput.value = digits.slice(0, 10);
    }

    function sanitiseAmount() {
      const digits = getDigits(amountInput.value).replace(/^0+(?=\d)/, '').slice(0, 9);
      amountInput.value = digits;
    }

    function syncSelect(select) {
      select.classList.toggle('is-placeholder', select.value === '');
    }

    // Keep selects visually in sync with their placeholder state
    [citySelect, loanTypeSelect].forEach((select) => {
      syncSelect(select);
      select.addEventListener('change', () => syncSelect(select));
    });

    // Wire up text/number-like inputs
    fieldDefs.forEach((def) => {
      if (def.key === 'consent') {
        def.input.addEventListener('change', () => validateField(def));
        return;
      }

      if (def.key === 'cityState' || def.key === 'loanType') {
        def.input.addEventListener('change', () => validateField(def));
        def.input.addEventListener('blur', () => validateField(def));
        return;
      }

      def.input.addEventListener('input', () => {
        if (def.key === 'mobile') sanitiseMobile();
        if (def.key === 'loanAmount') sanitiseAmount();
        // Live-correct an error as soon as the user starts fixing it
        if (def.input.closest('.form-field').classList.contains('has-error')) validateField(def);
      });

      def.input.addEventListener('blur', () => {
        if (def.key === 'fullName' && def.input.value.trim()) {
          def.input.value = def.input.value.trim().replace(/\s+/g, ' ');
        }
        if (def.key === 'loanAmount' && getDigits(def.input.value)) {
          def.input.value = formatAmount(def.input.value);
        }
        validateField(def);
      });
    });

    // Validate fields that already have an error as the user types
    fieldDefs.forEach((def) => {
      if (def.key === 'consent' || def.key === 'cityState' || def.key === 'loanType') return;
      def.input.addEventListener('keyup', () => {
        if (def.input.closest('.form-field').classList.contains('has-error')) validateField(def);
      });
    });

    function populateSuccess() {
      const fullName = nameInput.value.trim().replace(/\s+/g, ' ');
      const rawFirstName = fullName.split(' ')[0];
      const firstName = rawFirstName.charAt(0).toUpperCase() + rawFirstName.slice(1);
      const mobile = getDigits(mobileInput.value);
      const amount = parseAmount(amountInput.value);
      const reference = 'CAL-' + Math.floor(100000 + Math.random() * 900000);

      $('#success-name').textContent = firstName;
      $('#success-loan').textContent = loanTypeSelect.value;
      $('#success-amount').textContent = formatINR(amount);
      $('#success-mobile').textContent = '+91 ' + mobile.slice(0, 5) + ' ' + mobile.slice(5);
      $('#success-ref').textContent = reference;
      $('#success-city').textContent = citySelect.value;
      $('#success-type').textContent = loanTypeSelect.value;
      $('#success-amount-summary').textContent = formatINR(amount);

      form.hidden = true;
      successPanel.hidden = false;
      successPanel.focus({ preventScroll: true });
      successPanel.scrollIntoView({ behavior: scrollBehavior(), block: 'center' });
    }

    form.addEventListener('submit', (event) => {
      event.preventDefault();

      let firstInvalid = null;
      fieldDefs.forEach((def) => {
        const isValid = validateField(def);
        if (!isValid && !firstInvalid) firstInvalid = def;
      });

      if (firstInvalid) {
        const wrapper = firstInvalid.input.closest('.form-field');
        wrapper.scrollIntoView({ behavior: scrollBehavior(), block: 'center' });
        firstInvalid.input.focus({ preventScroll: true });
        return;
      }

      // All fields valid: show the sleek confirmation state.
      // NOTE: Connect your CRM / API endpoint here when deploying to production.
      populateSuccess();
    });

    const newApplicationBtn = $('#new-application');
    if (newApplicationBtn) {
      newApplicationBtn.addEventListener('click', () => {
        form.reset();
        fieldDefs.forEach((def) => setFieldState(def, ''));
        [citySelect, loanTypeSelect].forEach(syncSelect);
        successPanel.hidden = true;
        form.hidden = false;
        form.scrollIntoView({ behavior: scrollBehavior(), block: 'start' });
        nameInput.focus({ preventScroll: true });
      });
    }
  }
})();
