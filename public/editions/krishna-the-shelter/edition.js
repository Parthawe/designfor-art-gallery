const button = document.querySelector('#copy-message');
const message = document.querySelector('#interest-message');
const status = document.querySelector('#copy-status');
button.hidden = false;
button.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(message.value);
    status.textContent = 'Message copied. Paste it into your Instagram DM and send it.';
  } catch {
    message.focus();
    message.select();
    status.textContent = 'Message selected. Copy it and paste it into your Instagram DM.';
  }
});
