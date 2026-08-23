/**
 * SweetAlert2 behavior shared by the VitaBaraka admin pages.
 *
 * EJS forms provide the dialog text through data-confirm attributes. This file
 * only controls browser behavior; database and business logic stay in the
 * backend services.
 */
(() => {
  const CONFIRM_FORM_SELECTOR = "form[data-confirm]";
  const CHANGE_CONTROL_SELECTOR = "[data-confirm-change]";

  /** Colors and safe defaults shared by every confirmation dialog. */
  const dialogTheme = {
    background: "#fffdf8",
    color: "#19362c",
    confirmButtonColor: "#1f6b4f",
    cancelButtonColor: "#64756c",
    reverseButtons: true,
    focusCancel: true,
  };

  /** Destructive actions use a stronger warning color than normal updates. */
  function getActionStyle(type) {
    if (type === "danger") {
      return { icon: "warning", confirmButtonColor: "#b33a32" };
    }

    return { icon: "question", confirmButtonColor: "#1f6b4f" };
  }

  /** Read a form's data attributes and convert them into SweetAlert options. */
  function getDialogOptions(form) {
    const actionStyle = getActionStyle(form.dataset.confirmType);

    return {
      ...dialogTheme,
      ...actionStyle,
      title: form.dataset.confirmTitle || "Please confirm",
      text: form.dataset.confirmMessage || "Do you want to continue?",
      confirmButtonText: form.dataset.confirmButton || "Confirm",
      cancelButtonText: "Cancel",
      showCancelButton: true,
    };
  }

  /** Ask the administrator and return true only when Confirm was selected. */
  async function askForConfirmation(form) {
    const result = await Swal.fire(getDialogOptions(form));
    return result.isConfirmed;
  }

  /**
   * Status selects submit immediately after a change. Remembering the original
   * value lets us restore the visible selection when the admin presses Cancel.
   */
  function rememberPreviousControlValue(control) {
    control.addEventListener("focus", () => {
      control.dataset.previousValue = control.value;
    });
  }

  function restorePreviousControlValue(form) {
    const control = form.querySelector(CHANGE_CONTROL_SELECTOR);
    if (control?.dataset.previousValue) {
      control.value = control.dataset.previousValue;
    }
  }

  /** Disable repeated submissions after the administrator has confirmed. */
  function markFormAsSubmitting(form, submitButton) {
    form.setAttribute("aria-busy", "true");
    if (submitButton) submitButton.disabled = true;
  }

  /** Submit again through the browser so required-field validation still runs. */
  function submitConfirmedForm(form, submitButton) {
    form.dataset.confirmed = "true";
    form.requestSubmit(submitButton || undefined);
  }

  /** Pause submission, show the dialog, then continue or restore the form. */
  async function handleConfirmation(event) {
    const form = event.currentTarget;
    const submitButton = event.submitter;

    // The second submit event is the approved request; let it reach the server.
    if (form.dataset.confirmed === "true") {
      markFormAsSubmitting(form, submitButton);
      return;
    }

    event.preventDefault();
    const confirmed = await askForConfirmation(form);

    if (confirmed) {
      submitConfirmedForm(form, submitButton);
    } else {
      restorePreviousControlValue(form);
    }
  }

  /** Connect the reusable behavior after the admin page has loaded. */
  function initializeAdminDialogs() {
    document
      .querySelectorAll(CHANGE_CONTROL_SELECTOR)
      .forEach(rememberPreviousControlValue);

    document
      .querySelectorAll(CONFIRM_FORM_SELECTOR)
      .forEach((form) => form.addEventListener("submit", handleConfirmation));
  }

  initializeAdminDialogs();
})();
