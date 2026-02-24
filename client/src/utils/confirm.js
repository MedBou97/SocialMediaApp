// confirm.js
import Swal from "sweetalert2";
import withReactContent from "sweetalert2-react-content";
const MySwal = withReactContent(Swal);

export default async function confirm({
  title = "Delete this post?",
  text = "This can't be undone.",
  confirmText = "Delete",
  cancelText = "Cancel",
  showCancel = true,
} = {}) {
  const { isConfirmed } = await MySwal.fire({
    title,
    text,
    icon: "warning",
    showCancelButton: showCancel,
    confirmButtonText: confirmText,
    cancelButtonText: cancelText,
    reverseButtons: true,
  });
  return isConfirmed;
}

export async function confirmBan({
  title = "Ban this user?",
  text = "Please provide a reason for banning.",
  confirmText = "Ban",
  cancelText = "Cancel",
} = {}) {
  const { value: reason, isConfirmed } = await MySwal.fire({
    title,
    text,
    icon: "warning",
    input: "textarea", // you can use "text" or "textarea"
    inputPlaceholder: "Enter reason here...",
    showCancelButton: true,
    confirmButtonText: confirmText,
    cancelButtonText: cancelText,
    reverseButtons: true,
    inputValidator: (value) => {
      if (!value) {
        return "You need to provide a reason!";
      }
    },
  });

  return { isConfirmed, reason };
}
