document.addEventListener('DOMContentLoaded', () => {
    const envelopeSection = document.getElementById('envelopeSection');
    const envelope = document.getElementById('envelope');
    const letterSection = document.getElementById('letterSection');
    const celebrationSection = document.getElementById('celebrationSection');
    const yesBtn = document.getElementById('yesBtn');
    const noBtn = document.getElementById('noBtn');
    const bgMusic = document.getElementById('bgMusic');
    const videoBtn = document.getElementById('videoBtn');
    const videoContainer = document.getElementById('videoContainer');
    const memoriesVideo = document.getElementById('memoriesVideo');
    const closeVideo = document.getElementById('closeVideo');

    // Preload music to prevent delay
    bgMusic.load();

    // Preload music to prevent delay
    bgMusic.load();

    // WARN: Mobile browsers require interaction to play audio.
    // The delay "starting late" is often the AudioContext waking up.
    // We try to "warm up" the audio on the FIRST touch anywhere on the screen.
    const warmUpAudio = () => {
        if (isEnvelopeOpen) return; // Don't interfere if actual play started

        // Play silently to keep audio thread active and buffered
        // This prevents the "start delay" on Netlify/mobile
        const originalVolume = bgMusic.volume;
        bgMusic.volume = 0.001; // Almost silent, but technically "playing"
        bgMusic.play().then(() => {
            console.log("Audio warmed up and playing silently.");
            // Do NOT pause. Keep it running so the stream is hot.
        }).catch(e => {
            console.log("Audio warmup failed (expected if not trusted event):", e);
        });

        // Remove listeners so it only runs once
        document.removeEventListener('touchstart', warmUpAudio);
        document.removeEventListener('click', warmUpAudio);
    };

    // Listen on the whole document for the first potential interaction
    document.addEventListener('touchstart', warmUpAudio, { passive: true, once: true });
    document.addEventListener('click', warmUpAudio, { once: true });

    // 1. Envelope Interaction
    let isEnvelopeOpen = false;

    const openEnvelope = (e) => {
        if (isEnvelopeOpen) return;

        // Prevent default behavior for touch events to avoid ghost clicks,
        // but only if it's a touch event.
        if (e.type === 'touchstart') {
            e.preventDefault();
        }

        isEnvelopeOpen = true;
        envelope.classList.add('open');

        // Start music immediately on first interaction (envelope open)
        // Start music immediately on first interaction (envelope open)
        // If warmup worked, it's already playing silently. We just need to volume up.
        bgMusic.volume = 0.5; // Set volume up
        if (bgMusic.paused) {
            bgMusic.play().catch(e => console.log("Audio play failed (user interaction needed first):", e));
        }

        setTimeout(() => {
            envelopeSection.style.opacity = '0';
            setTimeout(() => {
                envelopeSection.classList.add('hidden');
                letterSection.classList.remove('hidden');
                letterSection.style.opacity = '1';
            }, 1000); // Wait for fade out
        }, 1500); // Wait for flap animation
    };

    envelope.addEventListener('click', openEnvelope);
    envelope.addEventListener('touchstart', openEnvelope);

    // 2. Letter Scroll & Interaction
    // UPDATED: Scroll listener needs to be on the inner .letter-text which now handles scrolling
    const letterText = document.querySelector('#letterSection .letter-text');
    const questionBox = document.querySelector('.question-box');

    if (letterText) {
        letterText.addEventListener('scroll', () => {
            const scrollPosition = letterText.scrollTop + letterText.clientHeight;
            const scrollHeight = letterText.scrollHeight;

            // Reveal question when scrolled near bottom (within 50px)
            if (scrollPosition >= scrollHeight - 50) {
                questionBox.style.opacity = '1';
            }
        });
    }

    // 3. "No" Button Evasion
    const moveNoButton = () => {
        // Ensure button is in body to avoid clipping/overflow issues from letter container
        if (noBtn.parentNode !== document.body) {
            document.body.appendChild(noBtn);
            noBtn.style.position = 'fixed';
            noBtn.style.zIndex = '9999'; // Ensure it's on top of everything
        }

        // Get viewport dimensions
        const viewportWidth = window.innerWidth;
        const viewportHeight = window.innerHeight;

        // Button dimensions (fallback to 100x50 if not rendered yet, though it should be)
        const btnWidth = noBtn.offsetWidth || 100;
        const btnHeight = noBtn.offsetHeight || 50;

        // Calculate safe boundaries
        const maxX = viewportWidth - btnWidth - 20;
        const maxY = viewportHeight - btnHeight - 20;

        const randomX = Math.max(10, Math.random() * maxX); // Keep at least 10px from edge
        const randomY = Math.max(10, Math.random() * maxY);

        noBtn.style.left = randomX + 'px';
        noBtn.style.top = randomY + 'px';
    };

    noBtn.addEventListener('click', (e) => {
        e.stopPropagation(); // Prevent bubbling locally
        moveNoButton();
    });
    // Use touchstart for mobile to ensure responsiveness
    noBtn.addEventListener('touchstart', (e) => {
        e.preventDefault(); // Prevent click
        moveNoButton();
    });
    noBtn.addEventListener('mouseover', moveNoButton);

    // 4. "Yes" Button Interaction
    const handleYes = (e) => {
        if (e.type === 'touchstart') e.preventDefault();

        // Remove No button completely
        noBtn.remove();

        // Play Music
        // Music is already playing, just ensure volume/playback
        if (bgMusic.paused) bgMusic.play();

        // Start Sakura Rain
        startSakura();

        // Transition to celebration
        letterSection.style.opacity = '0';
        setTimeout(() => {
            letterSection.classList.add('hidden');

            // Prepare celebration section for fade-in
            celebrationSection.classList.remove('hidden');

            // Force reflow to ensure the browser registers the initial opacity: 0 state
            void celebrationSection.offsetWidth;

            // Fade in smoothly
            celebrationSection.style.opacity = '1';
        }, 1000);
    };

    yesBtn.addEventListener('click', handleYes);
    yesBtn.addEventListener('touchstart', handleYes);

    // 5. Celebration Letter Scroll & Video Interaction
    const celebrationLetterText = document.querySelector('#celebrationLetter .letter-text');
    const videoBox = document.querySelector('.video-box');

    if (celebrationLetterText) {
        celebrationLetterText.addEventListener('scroll', () => {
            const scrollPosition = celebrationLetterText.scrollTop + celebrationLetterText.clientHeight;
            const scrollHeight = celebrationLetterText.scrollHeight;

            if (scrollPosition >= scrollHeight - 50) {
                videoBox.style.opacity = '1';
            }
        });
    }

    const playVideo = (e) => {
        if (e && e.type === 'touchstart') e.preventDefault();
        videoContainer.classList.remove('hidden');
        memoriesVideo.currentTime = 0; // Play video from beginning

        // Play video first, then ensure music continues
        memoriesVideo.play().then(() => {
            if (bgMusic.paused) {
                bgMusic.volume = 0.5;
                bgMusic.play().catch(e => console.log("Music play failed:", e));
            }
        }).catch(e => console.log("Video play failed:", e));

        stopSakura(); // Stop rain while watching

        // --- Telegram/WebView Hardening (Without Audio API) ---
        // 1. Aggressive Resume Listener: If music pauses while video is playing (and not closed), resume it.
        const enforceMusic = () => {
            if (!videoContainer.classList.contains('hidden') && bgMusic.paused) {
                console.log("Music paused unexpectedly (Telegram?), resuming...");
                bgMusic.play().catch(e => console.error("Force resume failed:", e));
            }
        };
        bgMusic.addEventListener('pause', enforceMusic);

        // 2. Watchdog: Check every second if music died
        const musicWatchdog = setInterval(() => {
            if (videoContainer.classList.contains('hidden')) {
                clearInterval(musicWatchdog);
                bgMusic.removeEventListener('pause', enforceMusic);
                return;
            }
            if (bgMusic.paused) {
                console.log("Watchdog found music paused, resuming...");
                bgMusic.play().catch(e => console.error("Watchdog resume failed:", e));
            }
        }, 1000);
    };

    if (videoBtn) {
        videoBtn.addEventListener('click', (e) => {
            e.stopPropagation(); // Prevent double triggering if mapped to parent
            playVideo();
        });

        videoBtn.addEventListener('touchstart', (e) => {
            e.preventDefault();
            e.stopPropagation();
            playVideo();
        });
    }

    const handleCloseVideo = (e) => {
        if (e.type === 'touchstart') e.preventDefault();
        memoriesVideo.pause();
        videoContainer.classList.add('hidden');
        startSakura(); // Resume rain
    };

    closeVideo.addEventListener('click', handleCloseVideo);
    closeVideo.addEventListener('touchstart', handleCloseVideo);

    // Sakura Rain Logic
    let sakuraInterval;

    function startSakura() {
        const sakuraContainer = document.getElementById('sakuraContainer');

        // Avoid multiple intervals if clicked multiple times
        if (sakuraInterval) clearInterval(sakuraInterval);

        const isMobile = window.innerWidth < 768;
        const intervalTime = isMobile ? 800 : 300; // Slower creation on mobile

        // Create a petal
        sakuraInterval = setInterval(() => {
            // Limit max petals to prevent infinite DOM growth/lag
            if (sakuraContainer.childElementCount > (isMobile ? 20 : 50)) {
                return;
            }

            const petal = document.createElement('div');
            petal.classList.add('sakura');

            // Randomize size, position, and duration
            const size = Math.random() * 10 + 10 + 'px'; // 10px to 20px
            petal.style.width = size;
            petal.style.height = size;
            petal.style.left = Math.random() * 100 + 'vw';
            petal.style.animationDuration = Math.random() * 3 + 2 + 's'; // 2s to 5s

            sakuraContainer.appendChild(petal);

            // Remove petal after animation finishes
            setTimeout(() => {
                petal.remove();
            }, 5000);
        }, intervalTime);
    }

    function stopSakura() {
        clearInterval(sakuraInterval);
    }
});
