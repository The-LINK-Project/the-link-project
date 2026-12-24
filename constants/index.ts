export const navLinks = [
    {
        // Its name is nav.home in messages/, and so on
        key: "home",
        route: "/",
    },
    {
        key: "contact",
        route: "/contact",
    },
    {
        key: "about",
        route: "/about",
    },
    {
        key: "outreach",
        // What the header shows on screens too narrow for the full name
        shortKey: "outreachShort",
        route: "/outreach",
    },
    {
        key: "dashboard",
        route: "/dashboard",
    },
] as const;

export const frequentlyAskedQuestions = [
    { questionKey: "q1", answerKey: "a1" },
    { questionKey: "q3", answerKey: "a3" },
    { questionKey: "q4", answerKey: "a4" },
    { questionKey: "q5", answerKey: "a5" },
];

export const aboutUsInformation = [
    {
        name: "Adrish",
        role: "Co-Founder",
        image: "/assets/about-us/adrish.jpg",
    },
    {
        name: "Alexandre",
        role: "Co-Founder",
        image: "/assets/about-us/alex.jpg",
    },
    {
        name: "Ruhan",
        role: "Co-Founder",
        image: "/assets/about-us/ruhan.jpg",
    },
    {
        name: "Videep",
        role: "Co-Founder",
        image: "/assets/about-us/videep.jpg",
    },
];

// Photos shown in the International Migrants Day gallery on the landing page.
// Files live in `public/assets/events/migrants-day/`. To add or swap photos,
// drop the image into that folder and add/replace its path below (paths are
// relative to `public/`). Use lowercase extensions — production servers are
// case-sensitive. Tiles are square (object-cover), so center the subject.
export const migrantsDayPhotos = [
    "/assets/events/migrants-day/photo-1.jpg",
    "/assets/events/migrants-day/photo-2.jpg",
    "/assets/events/migrants-day/photo-3.jpg",
    "/assets/events/migrants-day/photo-4.jpg",
    "/assets/events/migrants-day/photo-5.jpg",
    "/assets/events/migrants-day/photo-6.jpg",
    "/assets/events/migrants-day/photo-7.jpg",
];

export const defaultConvoHistory = {
    role: "User",
    message: "Hello",
};
