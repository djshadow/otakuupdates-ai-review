import React, { useEffect } from 'react';

// Helper to dynamically load the AdSense script if it's not already loaded
function loadAdsScript() {
  const script = document.createElement('script');
  script.async = true;
  script.src =
    'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-8663117843489785';
  script.crossOrigin = 'anonymous';
  document.body.appendChild(script);
}

// AdSense component to display the ad
function AdSense() {
  useEffect(() => {
    // If the script isn't loaded, load it
    if (!window.adsbygoogle) {
      loadAdsScript();
    } else {
      try {
        window.adsbygoogle.push({});
      } catch (e) {
        console.error(e);
      }
    }
  }, []);

  return (
    <ins
      className="adsbygoogle"
      style={{ display: 'inline-block', width: '300px', height: '250px' }}
      data-ad-client="ca-pub-8663117843489785"
      data-ad-slot="6257096286"
    ></ins>
  );
}

export default function OffcanvasSidebar() {
  return (
    <div className="col-lg-3 col-xl-3">
      {/* Responsive offcanvas body START */}
      <div className="offcanvas-lg offcanvas-end" tabIndex="-1" id="offcanvasSidebar">
        {/* Offcanvas header can go here if needed */}

        {/* Offcanvas body */}
        <div className="offcanvas-body p-3 p-lg-0">
          <div className="card bg-light w-100">
            {/* Card body START */}
            <div className="card-body p-3">
              {/* Avatar and content */}
              <div className="text-center mb-3">
                <div className="col-md-6 col-lg-4">
                  {/* Add your content here */}
                  <p>Your custom sidebar content</p>
                </div>
              </div>
            </div>
            {/* Card body END */}

            {/* Sticky Ads START */}
            <div data-sticky data-margin-top="80" data-sticky-for="1199">
              <div
                className="_250"
                style={{ fontSize: '11px', left: '35px', textAlign: 'center' }}
              >
                Advertisements
              </div>
              <div className="card shadow rounded-3 overflow-hidden">
                <div className="row g-0 align-items-center">
                  {/* AdSense Ad */}
                  <div className="col-sm-6 col-md-12 col-lg-12">
                    <AdSense />
                  </div>
                  {/* Title and additional content can be added here */}
                </div>
              </div>
            </div>
            {/* Sticky Ads END */}
          </div>
        </div>
      </div>
      {/* Responsive offcanvas body END */}
    </div>
  );
}
