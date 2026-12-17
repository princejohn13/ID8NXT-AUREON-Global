const project = {
  director: "Prince John",
  concept: "",
  audience: "",
  credits: "",
  tools: "",
  audio: [], // Relative URLs of full-length, simultaneous tracks
  shots: Array.from({ length: 8 }, (_, i) => ({
    start: [0, 3, 5, 10, 15, 20, 23, 26][i],
    sheet: "assets/storyboards/SB-" + String(i+1).padStart(2,"0") + ".png",
    image: "assets/cinematic-frames/CF-" + String(i+1).padStart(2,"0") + ".png",
    alt: [
      "Traveler outside Arrivals Gate 3 at night",
      "Traveler looking worried as she checks her phone",
      "Flight cancellation notice with WhatsApp support",
      "AUREON Global support chat showing transfer options",
      "Transfer confirmed for pickup at Arrivals Gate 3",
      "Traveler smiling at her phone",
      "Chauffeur holding the car door open at Gate 3",
      "AUREON Global — Your Global Travel Partner. Chat on WhatsApp."
    ][i],
    video: "",
    storyboardTitle: [
      "ALONE AFTER MIDNIGHT", "THE UNEXPECTED PROBLEM",
      "HELP IS WITHIN REACH", "A CONVERSATION THAT MATTERS",
      "PROBLEM SOLVED", "A MOMENT OF RELIEF",
      "THE JOURNEY CONTINUES", "BRAND PROMISE"
    ][i],
    screenplay: null
  }))
};
