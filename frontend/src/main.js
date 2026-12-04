import './style.css'

const audio = document.querySelector('.audio-player');
const playButton = document.querySelector('.play-button');
const playIcon = document.querySelector('.play-icon');
const pauseIcon = document.querySelector('.pause-icon');
const progressBar = document.querySelector('.progress-bar');

const currentTiming = document.querySelector('.current-time');
const totalTiming = document.querySelector('.total-time');

const albumCover = document.querySelector('.album img');
const trackTitle = document.querySelector('.track-title');
const trackArtist = document.querySelector('.track-artist');

const previousCover = document.querySelector('.previous-info img');
const previousTitle = document.querySelector('.previous-title');
const previousArtist = document.querySelector('.previous-artist');

const radioStartTime = Math.floor(Date.now() / 1000);
let isListening = false;

let activeLayer = 1;

function updateBackground(image) {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;
    ctx.drawImage(image, 0, 0);
    const imageData = ctx.getImageData(
        0,
        0,
        canvas.width,
        canvas.height
    );

    const colors = [];
    const colorFrequency = new Map();

    for (let i = 0; i < imageData.data.length; i += 400) {
        const r = imageData.data[i];
        const g = imageData.data[i + 1];
        const b = imageData.data[i + 2];

        const colorKey = `${Math.round(r / 10) * 10}, ${Math.round(g / 10) * 10}, ${Math.round(b / 10) * 10}`;

        if (colorFrequency.has(colorKey)) {
            colorFrequency.set(colorKey, colorFrequency.get(colorKey) + 1);
        } else {
            colorFrequency.set(colorKey, 1);
        }

        colors.push({r, g, b});
    }
    const sortedColors = [...colorFrequency.entries()];
    sortedColors.sort((a, b) => b[1] - a[1]);
    const dominantColors = sortedColors.slice(0, 3);

    const colorValues = dominantColors.map(([color]) => color);
    const cssColors = colorValues.map((color) => `rgb(${color})`).join(", ");
    const [r, g, b] = colorValues[0].split(', ').map(Number);

    const lightAccentColor = `rgb(
        ${Math.min(r + 100, 255)},
        ${Math.min(g + 100, 255)},
        ${Math.min(b + 100, 255)}
    )`;
    document.body.style.setProperty('--accent-color', lightAccentColor);

    const gradient = `linear-gradient(135deg, ${cssColors})`;
    document.body.style.setProperty('--track-info-gradient', gradient);

    if (activeLayer === 1) {
        document.body.style.setProperty('--gradient-after', gradient);
        document.querySelector('.track-info').style.setProperty('--track-gradient-after', gradient);
        document.body.offsetHeight;

        document.body.style.setProperty('--opacity-after', '1');
        document.body.style.setProperty('--opacity-before', '0');
        document.querySelector('.track-info').style.setProperty('--track-opacity-after', '1');
        document.querySelector('.track-info').style.setProperty('--track-opacity-before', '0');
    } else {
        document.body.style.setProperty('--gradient-before', gradient);
        document.querySelector('.track-info').style.setProperty('--track-gradient-before', gradient);
        document.body.offsetHeight;

        document.body.style.setProperty('--opacity-after', '0');
        document.body.style.setProperty('--opacity-before', '1');
        document.querySelector('.track-info').style.setProperty('--track-opacity-after', '0');
        document.querySelector('.track-info').style.setProperty('--track-opacity-before', '1');
    }

    activeLayer = activeLayer === 1 ? 2 : 1;
}


const tracks = [
    {
        src: "/hisohkah - School Rooftop.mp3",
        title: "school rooftop",
        artist: "hisohkah",
        cover: "/src/assets/main.jpg",
    },
    {
        src: "/hisohkah - bike ride.mp3",
        title: "bike ride",
        artist: "hisohkah",
        cover: "/src/assets/ride bike.jpg"
    },
    {
        src: "/hisohkah - Cherry Blossom Scatter.mp3",
        title: "cherry blossom",
        artist: "hisohkah",
        cover: "/src/assets/images.jpeg"
    }
]

let playlist = [...tracks];

function shuffleTracks() {
    for (let i = playlist.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [playlist[i], playlist[j]] = [playlist[j], playlist[i]];
    }
}
shuffleTracks();

const trackPromises = tracks.map((track) => {
    return new Promise((resolve, reject) => {
        const metadataAudio = new Audio();
        metadataAudio.src = track.src;

        metadataAudio.addEventListener("loadedmetadata", () => {
            track.duration = metadataAudio.duration;
            resolve();
        });

        metadataAudio.addEventListener("error", () => {
            reject(new Error(`Не удалось загрузить ${track.src}`));
        });
    });
});


let totalDuration = 0;
let currentCycle = 0;
let previousCycleLastTrack = null;

Promise.all(trackPromises)
    .then(() => {

        for (const track of tracks) {
            totalDuration += track.duration;
        }

        let loadedBackgroundSrc = null;

        setInterval(() => {
            const current = getRadioState();

            if (isListening === true && loadedAudioSrc !== current.track.src) {
                loadedAudioSrc = current.track.src;
                audio.src = loadedAudioSrc;

                audio.addEventListener('loadedmetadata', () => {
                    if (isListening === false) return;
                    const radioState = getRadioState();
                    audio.currentTime = radioState.elapsed;

                    audio.play().catch(console.error);
                }, { once: true });
            }

            const totalMinutes = Math.floor(current.track.duration / 60);
            const totalSeconds = Math.floor(current.track.duration % 60);
            const formattedTotalMinutes = String(totalMinutes).padStart(2, '0');
            const formattedTotalSeconds = String(totalSeconds).padStart(2, '0');
            totalTiming.textContent = `${formattedTotalMinutes}:${formattedTotalSeconds}`;

            const progressPercent = (current.elapsed / current.track.duration) * 100;
            progressBar.style.width = `${progressPercent}%`;

            trackTitle.textContent = current.track.title;
            trackArtist.textContent = current.track.artist;
            if (loadedBackgroundSrc !== current.track.cover) {
                loadedBackgroundSrc = current.track.cover;
                albumCover.onload = () => {
                    updateBackground(albumCover);
                }
                albumCover.src = current.track.cover;
            }

            previousTitle.textContent = current.previousTrack.title;
            previousArtist.textContent = current.previousTrack.artist;
            previousCover.src = current.previousTrack.cover;

            const radioMinutes = Math.floor(current.elapsed / 60);
            const radioSeconds = Math.floor(current.elapsed % 60);
            const formattedRadioMinutes = String(radioMinutes).padStart(2, '0');
            const formattedRadioSeconds = String(radioSeconds).padStart(2, '0');

            currentTiming.textContent = `${formattedRadioMinutes}:${formattedRadioSeconds}`;

        }, 1000);
    })
    .catch((error) => {
        console.log(error);
    })



let loadedAudioSrc = null;


playButton.addEventListener('click', () => {
    isListening = !isListening;
    const current = getRadioState();

    if (isListening === true) {

        if (loadedAudioSrc !== current.track.src) {

            loadedAudioSrc = current.track.src;
            audio.src = loadedAudioSrc;

            audio.addEventListener("loadedmetadata", () => {

                const radioState = getRadioState();
                audio.currentTime = radioState.elapsed;
                audio.play();

            }, { once: true });
        } else {
            audio.currentTime = current.elapsed;
            audio.play();
        }

    } else {
        audio.pause();
    }
})

audio.addEventListener("play", () => {
    playIcon.style.display = "none";
    pauseIcon.style.display = "block";
})

audio.addEventListener("pause", () => {
    playIcon.style.display = "block";
    pauseIcon.style.display = "none";
})

audio.addEventListener("error", (event) => {
    if (audio.error.code === 1) {
        console.log("Загрузка аудио была прервана");
    } else if (audio.error.code === 2) {
        console.log("Сетевая ошибка");
    } else if (audio.error.code === 3) {
        console.log("Ошибка декодирования аудио.");
    } else if (audio.error.code === 4) {
        console.log("Источник аудио не поддерживается");
    } else {
        console.log("Неизвестная ошибка аудио");
    }
})

function getElapsedTime () {
    let currentTime = Date.now() / 1000;
    let elapsedTime = currentTime - radioStartTime;

    return elapsedTime;
}

function getCurrentTrack(elapsedTime) {
    let remainingTime = elapsedTime;

    for (let i = 0; i < playlist.length; i++) {

        if (remainingTime < playlist[i].duration) {
            return {
                track: playlist[i],
                elapsed: remainingTime, // seconds after track start
                index: i
            }
        }

        remainingTime -= playlist[i].duration;
    }
}

function getRadioState() { // return current track and past time
    const elapsedTime = getElapsedTime();
    const cycleIndex = Math.floor(elapsedTime / totalDuration);


    if (cycleIndex !== currentCycle) {
        previousCycleLastTrack = playlist[playlist.length - 1];
        shuffleTracks();

        if (playlist[0] === previousCycleLastTrack) {
            const randomIndex = Math.floor(Math.random() * (playlist.length - 1)) + 1;
            [playlist[0], playlist[randomIndex]] = [playlist[randomIndex], playlist[0]];
        }

        currentCycle = cycleIndex;
    }

    const elapsedInCycle = elapsedTime % totalDuration;
    const current = getCurrentTrack(elapsedInCycle);
    const previousTrack = current.index === 0 && previousCycleLastTrack !== null
        ? previousCycleLastTrack
        : playlist[(current.index - 1 + playlist.length) % playlist.length];

    return {
        ...current,
        previousTrack: previousTrack
    };
}
