import { useEffect, useRef, useState } from "react";

// function to debounce keyboard stokes when user is searching other users
export default function useDebounce(value, delay = 300) {
  const [debounced, setDebounced] = useState(value);
  const t = useRef();

  useEffect(() => {
    clearTimeout(t.current);
    t.current = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t.current);
  }, [value, delay]);

  return debounced;
}
