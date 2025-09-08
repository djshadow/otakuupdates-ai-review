// resources/js/Components/Footer.jsx
import React from 'react';

export default function Footer() {
  return (
    <footer className="bg-light text-center p-3">
      <p>&copy; {new Date().getFullYear()} OtakuUpdates. All rights reserved.</p>
    </footer>
  );
}
