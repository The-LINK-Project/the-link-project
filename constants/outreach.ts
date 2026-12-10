// Community outreach page (/outreach): photos from the events we've run or
// joined, and nothing else on the page.
//
// Photos live in public/assets/outreach/ as WebP, at most 2000px on the long
// edge, with no location or camera details. Every participant's face is
// blurred; only our own team is shown clearly. Run new photos through the
// face blur tool (/admin) before adding them here, and check every face.
//
// The list order is the order on the page, row by row. It is mixed on
// purpose, so no two neighbouring photos come from the same event, and
// chosen so the last row comes out about full at each screen size (the
// rows are in app/[locale]/(root)/outreach/page.tsx): check both when adding. Each photo's alt text is in messages/*.json under
// outreach.photos.<id>.

export const outreachEventIds = ["imd", "home", "mwc-workshop", "mwc-appreciation"] as const;

export type OutreachEventId = (typeof outreachEventIds)[number];

export type OutreachPhoto = {
    id: string;
    event: OutreachEventId;
    width: number;
    height: number;
    /** A 24px copy of the photo, shown blurred while the real one loads. */
    blurDataURL: string;
};

export const outreachPhotos: OutreachPhoto[] = [
    {
        id: "mwc-poster-pitch",
        event: "mwc-workshop",
        width: 2000,
        height: 1125,
        blurDataURL: "data:image/webp;base64,UklGRsoAAABXRUJQVlA4IL4AAACQBACdASoYAA4APtFUo0uoJKMhsAgBABoJQBYdsYYTCWIDZGmulNwEeYTWRIAA/sj9/Kr80IC0TFvOiEu5hBRBBSFpMbB4DpILnSkkwwmtX/5K/SL7cMq6yrQxA5sXqglM36J+h1Oiz6u8dyY9lx+N56zhB4+71m/fV5TxGcf6gc62usQ9pRhB+7cIzvYA7GlJzqPDWpZk2U7dbXA20jmvHAEbz56T+AaNUBO/0BJMBjcZXg7YyAAi9wfBmAAA",
    },
    {
        id: "imd-map-group",
        event: "imd",
        width: 1600,
        height: 1200,
        blurDataURL: "data:image/webp;base64,UklGRtgAAABXRUJQVlA4IMwAAADQBQCdASoYABIAPtFcp04oJSOiKAqpABoJQBajUJbMC6u6AAJm9WUif5xEy4T9wiYaNB/BMam4AP7Q8RmEbE2NT1yM07mYFjuSQN1JynPGxg90XrCsX5vaV7cRZf+RoOcF06UvnlP/ppdNQShczeBVSiYgUkSHq3vrk4GlWkmEVesCJ7PtjLcK1whO0qKcuwbzVkdlrlv3OuTTr+feGjWbR+tOK1x+TWmmDOnjcWYvN/0mBWw7uoB9fwMfgxrDy6q5vw76qTuEcdDLYAA=",
    },
    {
        id: "home-game-huddle",
        event: "home",
        width: 2000,
        height: 1500,
        blurDataURL: "data:image/webp;base64,UklGRuQAAABXRUJQVlA4INgAAACwBQCdASoYABIAPtFepk6oJSMiKAqpABoJQBYj5l3UAgA24Df1nXfFOpTzKB+JlxIz4+ubz5QA/NVhrqPRopTNN71DRZd1txmt4noCzQI+kHV3yGBAwuDlkw6ofkz+pfQ7RNc/jFb7Cn+gQEIj4Fga+HlQfJygJVWsbr3HwonToq+NGHY/JoO590tpW0UYQWS8M85hsrOPJldabOaqxlAkJnM8MMk695yfIbDpqwW/X+qC2LNz0/Co3Aw70tDRJ9bsuwtFh9ywVkmtjQoHwz/NdbkADRUWAAA=",
    },
    {
        id: "appreciation-stage",
        event: "mwc-appreciation",
        width: 1080,
        height: 1350,
        blurDataURL: "data:image/webp;base64,UklGRuAAAABXRUJQVlA4INQAAAAwBgCdASoTABgAPtFWpk2oJCOiMBgIAQAaCWgArC/CSVpAfagAlbCtsxKDUr7GhGRLXYNbPG6yA0JAAP67YBhps1Su8wJLYMoG4GDQg93f6ZiU05nYd3afOQ/GguciicCi+xgwnKwoKTP3d5NfbgpOt1+sg4ikfG+SqNdvNCKo3iX8nzQi8Eo84FVV47zRw+lalfqpIDekWM6LH8c8VZuDRqoWMUdTUc9P1mskAZsA7jMgLgzyDK1fkVeSq5rxs9B9mgtNc12PcFPuUf7ntCdETgAAAA==",
    },
    {
        id: "home-drawing-hands",
        event: "home",
        width: 2000,
        height: 1500,
        blurDataURL: "data:image/webp;base64,UklGRroAAABXRUJQVlA4IK4AAABwBQCdASoYABIAPtFgqE+oJSOiKAgBABoJZQCdAA6zVq7ddiF+MLX8XYGtU8h+gSo4/UwAAPZ1DHIl57NgEXN6hN5yzlpNS4WNX5APlMacLe3Z61TRW088l7wyNto/WDP6n6thrMGZdIOy6Z/7wNdEbqwAmsKQa2Rqi8ePM62DJXdWHoOgs3pnwrDzHL+xmJ9t/Yr0IApC4K8Ozit3i7EovDAdPSKnff3BztTKAAA=",
    },
    {
        id: "mwc-presenting",
        event: "mwc-workshop",
        width: 2000,
        height: 1125,
        blurDataURL: "data:image/webp;base64,UklGRrwAAABXRUJQVlA4ILAAAAAwBACdASoYAA4APtFUo0uoJKMhsAgBABoJYwAL4BAACM1naUcO22T20DAA4DeRMHSDw6+IsYj+Vjp8BSBDsLDsDu5VeF7cgHNZsiuhDNZmWzP84ezFfMisSXDYGmZf63I4omuZowvRuF+2pdRPSfzfKUAmN4GdFtOodeQf6AI4TTYkCt4pQm2jy/ZRJnKD9x/5q67+mnXM1qlzRA9OZkPcTxNyZT7K2sAJspAOkkTAAA==",
    },
    {
        id: "home-laptop-help",
        event: "home",
        width: 2000,
        height: 1500,
        blurDataURL: "data:image/webp;base64,UklGRvoAAABXRUJQVlA4IO4AAABQBgCdASoYABIAPtFcpE6oJSMiKAqpABoJYwCxHt12fcB//xBchf6CVX+eBH/yTD16x+zsYfx5Z9RqAAD+3s3Fl+0J6Tzk8kFmF+6MVGE7Dr3nreMUwfaJMFszaMkn8uw7ax3a+5SpswQcwWk0sQm9oHYTlKlfNRhlC1ditst7HPT1u802zUNjuKstdGjLPbYde0qsWLUgqsnvRTTUhDZXd89WSOzfEZiHOOYXYEu/aX4AXR4zHY+s7OIZG6cfTznt/iBUfuxghQrzhCbr7l4GS+maVzDyowU7iE3eOUr/09jiiSoJBKBEd8bNYAAA",
    },
    {
        id: "imd-long-table",
        event: "imd",
        width: 830,
        height: 1600,
        blurDataURL: "data:image/webp;base64,UklGRsgAAABXRUJQVlA4ILwAAABQBACdASoMABgAPtFWpEuoJKOhsAgBABoJZgC7AdwLfDZ2jl5b0bdnn7QAAP4voSM9TXTl79mYHYByNTuvozBGQT26YvLpBQ6au+V0GojsNig8XtzDWRzja0W1fgYR/ywQi2+kPvcHnefBKGmbrzeqn/O7EGaYNJJ3/73zs0332htsucw/TWy7c7mEsdfvXw9N3100U0zdWcXK8y5zQ1UPjt9QCket0SeTL6ckL6SRLZpGv9DfwnmaxoAAAA==",
    },
    {
        id: "mwc-dormitory",
        event: "mwc-workshop",
        width: 2000,
        height: 1500,
        blurDataURL: "data:image/webp;base64,UklGRtgAAABXRUJQVlA4IMwAAAAwBQCdASoYABIAPtFcpk6oJKMiKAqpABoJZQDE2Yvgb8k0IpWEeiveARDMai0THWDLgAD+4lZKSSjov1W7WN5elyM/wZ1LT61xhPksCVRTuW2pXGngRuZ9MEVR+9wm/Xb4K7IiEkGhYD2kR45q+4kOzXhJjST5nWWNb4kDCUIWLEUHCb4lkrts220geH9KiBhe7IQCqcC9N3w8SKfbFOwZvkSkuSNfDQDWJFKvbiRDPVaFIb+KJuNu/qXggYJEYSAyDlbkh5wRNAAAAAA=",
    },
    {
        id: "home-small-group",
        event: "home",
        width: 2000,
        height: 1500,
        blurDataURL: "data:image/webp;base64,UklGRuQAAABXRUJQVlA4INgAAACwBQCdASoYABIAPtFgqU+oJaOiKAgBABoJYwC0+f/i2SjnEm0GZi7Ia3fABwvkA7RUOOH5gAAA/PLFj4yC6aIA85Ya6mt8TIF1AYUYrPWPbS4KvzQXR6G/rBrY6yQ9Is3GnCYOnxZVvH4K+VGPMJS/OTlJ1YnLRxZsk20UAGBKwnR1JMao9iMXN1xpi4AMZoy8d/k0q4iqCsoFP/OtrmHEPXR3Oc8QNUG6sL7f4PcGe64X7U4Xn95gwque+cSQs5pw8yrJYFl8qeu+YeIe16YF1G73i6AAAAA=",
    },
    {
        id: "appreciation-tables",
        event: "mwc-appreciation",
        width: 1200,
        height: 1600,
        blurDataURL: "data:image/webp;base64,UklGRtwAAABXRUJQVlA4INAAAAAwBQCdASoSABgAPtFcpU6oJKMiKAqpABoJYgCw/ftjeAC9VdKyQrtwous9fLZp2VtIQAD5EwmPvOy1R9BRKqe5XZRYGrUnrIQqMnuNJacc+vA1ogPIjZDrjF4N/2Q5nSTVta70chEdPQku18TccXa4lGrwzUmVNAwjDJfbQQxQfpijMqQQqUlvX/aFM0dKwH2QNlCF0ltCvz0sqWNfaLG22qjggmWZEpCDeWPOB/E2uU4WvajzLlOtAuJVWinQnGHWfkER1m9cFiAhSEDAAAAA",
    },
    {
        id: "home-matching-game",
        event: "home",
        width: 2000,
        height: 1500,
        blurDataURL: "data:image/webp;base64,UklGRrwAAABXRUJQVlA4ILAAAADwBACdASoYABIAPtFWpU2oJCOiMBgIAQAaCWMAtOgOF8Hdzk8DSzp4rBOyupny0DgA/rlICym/Aga4RkI2YsB6mCzNqBAuikFUJCmejc7tnDgfbDfpc4HuNXEd+GsPfP/7IYqHif8dUNs19Z2+2e+jVrhyWLgQpjlrQhrIxKK5cJSlmz+T5xoaT8ovkgR+sPKkrC+RAhev5A7OlEu3cIgqAdmqxU8LB5TYu4n41uSAAA==",
    },
    {
        id: "imd-banner-group",
        event: "imd",
        width: 1600,
        height: 1200,
        blurDataURL: "data:image/webp;base64,UklGRuoAAABXRUJQVlA4IN4AAADwBQCdASoYABIAPtFepE6oJSMiKAqpABoJZAC2+oM0b0lk6DKLq+3lQKh06xbQ1kfLpQ7B83dV1AD+5FAA88xQXvfti0R2SMXOedao4unS6EcBLJxKWm8dzmCFT9/kKRj+b+uhxZKNuiAT5U3H7s4+avLK7vjIJKxC7qvnpIXRvyzmbSFsB7swFBiJPD6HLe1lzjbUBY0xRebz9k3pb9IN7RN8h7b4oHYu17rUF+NGrn8T71+SmrcoO2r8unCpVc55aI0JYLOUseAhSVEBxD5Wp2lFzX0sGrKcUM4AAAA=",
    },
    {
        id: "home-room",
        event: "home",
        width: 2000,
        height: 1500,
        blurDataURL: "data:image/webp;base64,UklGRtQAAABXRUJQVlA4IMgAAADQBQCdASoYABIAPtFepU6oJSMiKAqpABoJZQCdM0xlrArScSbqylHFcrWyaS8KuVRPnIUiwtVQAP6OGcSoVdr8r7vqhJ8Vvvb+Ix29J8nJz4+EgNr83Vy7Jbr0w2L4UWiBDKt7Wf0BkjQ5xZrAAldvl2VZ5tjunwj/dzo8sxwkmfbRrFv4XlycvWiBd8Ixw/KHNa72NrnG7SEOwqseD7tsEHqFmmvyRSciNE81CspGK4b7v3nmX6Eh1eTOEiyrvXFbE0LZQ+IAAA==",
    },
    {
        id: "appreciation-filming",
        event: "mwc-appreciation",
        width: 1200,
        height: 1600,
        blurDataURL: "data:image/webp;base64,UklGRtgAAABXRUJQVlA4IMwAAABwBQCdASoSABgAPtFgqU+oJSOiKAgBABoJYgCxHyX4w8AAVK20nM6w3gKx/1FHjtK9O25AAMkjLYZBiYc4YudNGFFHsHJwF6QKYYYbY9jpi9tl55/X8Fvv8vrtLBwTbc4vkRp4Si3LDxXSLlV3x9Y7d2H13STKabdqCe+syOaLpVRBdbCUYZLL82jjp+aXdt+Aft67lOgiv+emxJIB8Vb/f29Ia+DefQICVp9ScIHAxCfkq1w9w2bZloaW10eywNaAYmcxC4iQAi8AAAA=",
    },
    {
        id: "mwc-phones",
        event: "mwc-workshop",
        width: 2000,
        height: 1125,
        blurDataURL: "data:image/webp;base64,UklGRrIAAABXRUJQVlA4IKYAAABwBACdASoYAA4APtFUo0uoJKMhsAgBABoJYwCdAYzk7K8ovJyRldkMtvHSAADfiqJcEFIk63sfyrnAIhQxvuk9/nKWP0C0ZiKaB/frHVSi2DrG3LUwsRXQdnwyHgENEezrMPUTwwZiRWNSh9ocpePojFM5ksn3b15h7+x3WZ6FGCZ7bp9QXAs3qFxvbza12vQHg6Nl0yKKdFc+6PsDmmJ+qvk0VAAA",
    },
    {
        id: "imd-prize",
        event: "imd",
        width: 1500,
        height: 2000,
        blurDataURL: "data:image/webp;base64,UklGRtYAAABXRUJQVlA4IMoAAACwBQCdASoSABgAPtFcpU6oJSMiKAqpABoJZQDInAgdgAXYLzxZOxV3mjre0dEI6v7UgZbsIAAA/ifyuTX7rEQ4ZD+RQUM2k6e15CkVA1zpwdCN+rPNfbfVEqLyk2Z1sDDW4hlkgd0RgbBPGqkwRhSJ2ZP/zGh6cF7NdZSJZFnKjBXjJ9fAoiqoUuceH9R4FEMwjSt04FmyzuEcZ1wG8rzXt0IrrQWcqice05VE10nmfGNKmOnhoVJXL+eHlQNWf2u12x6tFkhQAAAA",
    },
    {
        id: "home-pointing-screen",
        event: "home",
        width: 2000,
        height: 1500,
        blurDataURL: "data:image/webp;base64,UklGRqQAAABXRUJQVlA4IJgAAAAQBQCdASoYABIAPslUn0unpKKhsAwA8BkJZQAAYY4au3qSJhMZjA0iD8AHL2+0PUgAAP7w+v8Ii9/DainV4u1pUtSfdwTUIyHApUm60/LsegLdQDjQHe6wz/MOWcsIvAZwnm5pp4of/caOD7WyNi9HfjfpWPU7PAXgejaB+69/lxKXedq0ZB1u5ZWSa+vmZbMmZBIuPS8QAA==",
    },
    {
        id: "imd-crowd",
        event: "imd",
        width: 900,
        height: 1000,
        blurDataURL: "data:image/webp;base64,UklGRhABAABXRUJQVlA4IAQBAACwBQCdASoWABgAPtFgqU+oJSOiKAgBABoJQBbZMZeM+F05wXNBUoC+HgFKapkX8lLI/MPSFxAA/tocjDAR6ohNvhvj8eoRJoF8vh1CbeHvmx5n16Gq4OhkH4HufNLxS7xH5vgoRuUrRpyb04Ze2wvyk8kSepx4Q0NKFDApHMGOpz3bouqQZqEpolcWXBszZV1QW6LZ2QM4dEo1lASHTfE/HH84mS0djMfXBx0cZjFKXIrq1SDzM4Wa2leTqn8Rr1qWTdpzDQSBsjjZb2242RFZ381gPQh7sanyjz5C7yEgzyWfmIYy//R0ccoRmN/VS87bxtaFAtlybEb5xLNuScQsPqAAAA==",
    },
    {
        id: "appreciation-ballroom",
        event: "mwc-appreciation",
        width: 1200,
        height: 1300,
        blurDataURL: "data:image/webp;base64,UklGRuIAAABXRUJQVlA4INYAAADwBACdASoWABgAPtFcpk6oJSMiKAqpABoJQAAF+1HSPE4dxiHVyks52WYwS/QoxkAA/sv84O/GRBuT2Tl6tOcnS9cmkzYB/I+uJdE4JA9a42bJOnwms9JdJUm9y6j/NCZFLnFbW67PoRFWRDD7IwAo6JhSgqzcxF7KCDVpaOhOHZYtsjmDZN92NTCKSfH2JHwwSVDtXYoOK+cFnP9DNKrjq7eZeXRUGqgeF2Fr1jmpgrmzjF93c/sprDN+N5hOcE1uC0YDxl7trc5wrr5ciEmzWO/YAAAA",
    },
    {
        id: "imd-phones",
        event: "imd",
        width: 900,
        height: 1600,
        blurDataURL: "data:image/webp;base64,UklGRtgAAABXRUJQVlA4IMwAAACwBACdASoNABgAPtFWo0uoJKMhsAgBABoJbACdMoEUUI0DaFGmcujHCIY1l+l0AP12GwXwWBxTp66v8M5tk1SLoGgp8VWtjQ+rgyMANrecjPPqEcqW+zLe2/fn0sC1kmq1t3QRS7fYyOJYR36UOgk8TcwDaypTvKJA6ZQON4o6TWZaqJrtZgmEwYHe72RVr/tsgoi2Q2k1213xDLe1ClyV7B2EthK/2uVWF54IvvC/S6/z4P+512Z0OOsC/gB35/YbL/zNaQYKPUphAAA=",
    },
    {
        id: "home-wrong-answer",
        event: "home",
        width: 2000,
        height: 1500,
        blurDataURL: "data:image/webp;base64,UklGRrYAAABXRUJQVlA4IKoAAADQBACdASoYABIAPtFcpE0oJSOiMBgIAQAaCUAK5wA8dJJE2515j7vxHvAITVweAAD8fp3Yz6XYhidQXKJuom3wiQzKNZOvXXXUWtzPIqZ7WunW8zDBZkzlYSTa+9+lNCQVDjU+ap9Dw7NYBDA/kxc6zugFMN70xqNsg185yMzbV5pXfhbwTRaRiCvudDifsF9UQVw8HtR84yV8rZ5iOYFp0ZnrxfeAzAAAAA==",
    },
    {
        id: "mwc-thank-you",
        event: "mwc-workshop",
        width: 2000,
        height: 1125,
        blurDataURL: "data:image/webp;base64,UklGRs4AAABXRUJQVlA4IMIAAACQBACdASoYAA4APtFUo0uoJKMhsAgBABoJYwCdMoAlvxYY3TE9AXW4ry1AtYAA/bq9zYJurqOQkhkC1mMMhhOCVXiZbvjZF8WAbd/KLiYN3htB7jhMkbt+Gw4A9syR4Ds0jvkxqLSi5/tqcM+2xN+LNI+0w1wh+9vcCSzF+FxWut1xd/mPRL0niKHE2QoH2CPV3L677+16oP5/SY1cBLQX/seH5ErvsFIoxGGx+QEVmRg5RsWv6ju4YUaJFBj/glkAAA==",
    },
    {
        id: "imd-signup",
        event: "imd",
        width: 1200,
        height: 1600,
        blurDataURL: "data:image/webp;base64,UklGRuYAAABXRUJQVlA4INoAAABQBgCdASoSABgAPtFepk6oJSMiKAqpABoJQBfsFdqi2wBbIpwsb5n9s0B82kdUrYXQ8LAf9svvK7qGAAD+44gVggslp49uoioS9JhbumrtsgFxTEQ5jajDjPfUn+gpr7+YhqXITKWMWqr8eUPQAKReR4GNbuCZuryimr+mh7hPUFAcZTz/eHjyJ5BiBQjAkCexDp2iO73PccFoN/ONdqWCb4cDnSuWY/yvXhzagiyca8qcru0scpe5dXVM7EsoQj1BZ0NXB183qBl8PD8E6oAn8wzKLxHsjdAoAA==",
    },
    {
        id: "home-facilitator",
        event: "home",
        width: 2000,
        height: 1500,
        blurDataURL: "data:image/webp;base64,UklGRrQAAABXRUJQVlA4IKgAAABQBQCdASoYABIAPtFco02oJSMiKA1RABoJYwCdMtDBw3m4HKOToopRsM/d56XTZMaVpKgA+XP4BSWLGALfLO81OjqibpoBz9WgUR5uDK2R3MshKWaJ3VL6EKENATvcOVqsefhZinMYLGPYP6Sy9kMXrw+B5wSP8WutA8ZDmD50FOZAMmdaYK7LCff6xFgxcB9jF3eWZuFFLmIV1njihnmgRugDOsgAAAA=",
    },
    {
        id: "imd-handover",
        event: "imd",
        width: 1600,
        height: 1200,
        blurDataURL: "data:image/webp;base64,UklGRuAAAABXRUJQVlA4INQAAADQBQCdASoYABIAPtFco02oJSMiKA1RABoJZAC7INBgxAy0p4OqHsAidb8AUmqhZ6XW3HYApoAAAP7N++/lXXt1j8ohmKYxVtQ6QmxdxX73h+VKlFZ2qTZHtz1SQaw05ea0jjmV1GeXXiLYe9GytHj19k0K1kT97/5VPuRSjBqDawlHnLCFvsXqP6yc46o4i1E9TgYAS/grp0EFz5zgsAslmlktf0OS2Y3ZUeffvXyH3iICRfx+hcsOF/dxqqeKPXsBPDirviNxSYiS1FzJekUDuyy8AA==",
    },
    {
        id: "home-one-to-one",
        event: "home",
        width: 2000,
        height: 1500,
        blurDataURL: "data:image/webp;base64,UklGRswAAABXRUJQVlA4IMAAAABQBQCdASoYABIAPtFepU6oJSMiKAqpABoJQBWAAjMMm6JOeOcJb3gJbsgN+SMvMG/cyhAA3md1dkoJ0wdYDPmrqWiHIhm6GPWpnlkGIPOEx/pQgtb4v+7Pbcc0Q+X784h2Bm7QxaSAeu58l4BmdJ0zvSOwnQT17pfTMeYyiTjSZ6/wDVfgq2mkLOHgOx6EibNe+KjPkghx2TWpx08W/Isj9nFgFlE7gGjAww8kh+h9VMrO3al5JARl8kL3i+6hgAA=",
    },
    {
        id: "imd-smile",
        event: "imd",
        width: 900,
        height: 1600,
        blurDataURL: "data:image/webp;base64,UklGRsAAAABXRUJQVlA4ILQAAABQBACdASoNABgAPtFUo0uoJKMhsAgBABoJYgCdACPOTwRCkl+v3ZxBoEDAAP7cv/Ka5AzP6g19Yw9dL3rowc7p9b33CkJ5A4ErYnR3BGWYBFTvZ8eft0SWf3/ve+kOlyPizbzUgTiBkZrfNs9fw8PkvFnmOzDu+OR5owb8Dv84wilNs6pAgawt6w+n9gwzFYIK8gMjsG+J5Plj9Uh/8eV+paZYVn5eE3dKiIuHJ5BJYLYgAAA=",
    },
    {
        id: "home-laptop-table",
        event: "home",
        width: 2000,
        height: 1500,
        blurDataURL: "data:image/webp;base64,UklGRtYAAABXRUJQVlA4IMoAAADwBQCdASoYABIAPtFao00oJSMiKA1RABoJQBdmZoaoOiYRuPupvfEHgU+tEYTM4YIkG4KW15/UAAD+wYYMWRYnUL3oigU3ilD1pP0RjlV30h3xx1svM0ab6kqJxZA78dd0LnMquJ/lSTrO1f0UxNlmJwQaoGU8dmLsCIYvv4W0G+ZNqbZW4IGG3+mo9ioPXclIeYR1LiyF35xgjIcClClmjuLVuyTaTcEG01aysX5SYyvymy61xD+odM0+hjnTeAQA3mJqCe2qgAAA",
    },
    {
        id: "mwc-phone-signup",
        event: "mwc-workshop",
        width: 2000,
        height: 1125,
        blurDataURL: "data:image/webp;base64,UklGRrwAAABXRUJQVlA4ILAAAABQBACdASoYAA4APtFUo0uoJKMhsAgBABoJYgCw7Be3uQiVYqL4llozfJoQAP7vbP0rw7YWpYKbyRZVfB4/F2TRb+3fotK6uB8Q0faUdvPlpxzgpwAMy1pyhdlXFpFSfDeAVJKduh53gRsMXL8u94rrbgdclTo5VrK0Fw7+B+JFfM5Hz1Dy/gOcajDheo6YK/HHphRliljVy9+JDMp/sYUgsTc5+GQZFJ9CfZA0y0AAAA==",
    },
    {
        id: "home-circle",
        event: "home",
        width: 1500,
        height: 2000,
        blurDataURL: "data:image/webp;base64,UklGRtYAAABXRUJQVlA4IMoAAADQBQCdASoSABgAPtFYpk0oJSOiMBgIAQAaCWMAsR8y4gC2CoAC/qA3rZhbnfiITaJ0UhQJw7IAAP3KQveASAU3Bu2yXKPYBEHGFh3/ve+4bNNmW+ys2xcUY82WSK2cbn1a9ZnxiGUXmvOVvrTTpGSmGc5L09SbILQLEjnVVZzaV1+Jf0diMkP+hIeWZkhSodDRoNduEEiaSYjh9ypPUZCVkcQRzbKQgOc3Jmk141xscXlWeKwZiTSgVKP89I+q0guaUxKgy+6wg4AA",
    },
    {
        id: "mwc-staff-chat",
        event: "mwc-workshop",
        width: 2000,
        height: 1125,
        blurDataURL: "data:image/webp;base64,UklGRtYAAABXRUJQVlA4IMoAAABQBACdASoYAA4APtFUo0uoJKMhsAgBABoJQBWAO4Fv4HFfixjbqzwkLQwAAP4mPDrSsixIC1RXSLCiJxSlMw00tVSJ//1tfl4tKEUXnj5ilot8Y10xCN3vNRDL7O4itR5WRca23hvXrBRW8JViAPqKUiLhAPCnP/vfbND/+o6RYjXMoFw5/2I/+SnqU2oWA6BvX8xNyLoEyoa9gucvjdi+me+vO/3ljMJ8aOeELSoDdGO0xV2Gv200YPEEUdRz9oA2MRvkuYDwAAAA",
    },
    {
        id: "imd-flyers",
        event: "imd",
        width: 900,
        height: 920,
        blurDataURL: "data:image/webp;base64,UklGRjQBAABXRUJQVlA4ICgBAAAwBgCdASoXABgAPtFepk6oJSMiKAqpABoJbACxDJr6gFPuGWmmtoQn+mWdBdu9sopMKTMUMuxCgi2wAP7sMLKKpIoO3flCilvFZ/FvSex0NO9Wv/t5ljvu5xZ3XRSvAJ5bZxzgREjrQqWx2w0fhN247xXFffbvgZzzE0O7OnDW1aqLIxThabFkg3+FZBdZRQOnzfr1SFxSvflIeembhVFf8p5BXSQpEV13dxtyq79jqNM/djJh3/hHQA0cg9BdhtLRqQ2vG63ck+oVSw6LNy+trvSsjEmVqFdChoNUjQP+YNRt04fkzLwU/WN+VvpjQ/q6oiYuAPpxqutvau3/3vBsbyF89ACf0xesv/Hl/q/0+56Gz1vY9EbsAQpCsxtLoGnJAx1F/YAAAA==",
    },
    {
        id: "mwc-app-install",
        event: "mwc-workshop",
        width: 1500,
        height: 2000,
        blurDataURL: "data:image/webp;base64,UklGRuAAAABXRUJQVlA4INQAAAAwBgCdASoSABgAPtFUpU2oJCOiMBgIAQAaCWQAnTKEgsBxK5yOCiJuo5zv2lUOSvI2q5u4vtMD7QTsAP70OcwCLB8Dxg6TLwnqVU2Bank3ZWS4MZqHIdjkbAYZTl5YRM+57CO+c2rsSpz4+0j2pbD8KBlB/Z4X0glPjep0juNQ9aasvC8HCl65R/P9Lv4BJp/Uuw7RcZV+Jzbu9adKWlAsYr1ypJ4ji/kaIm+/j/i2ATcmXcjfjZNK+RY2Cu+IRQCYPTWL8eNTzD/ds8uJGy+2LTYAAA==",
    },
    {
        id: "home-leaning-in",
        event: "home",
        width: 2000,
        height: 1500,
        blurDataURL: "data:image/webp;base64,UklGRgwBAABXRUJQVlA4IAABAACwBQCdASoYABIAPtFcpk6oJSMiKAqpABoJQBOkJAQYwVrlAjZp0xNpq4wInVhmJLypIFyc50AA/fzztoEgT9x4n6UGfPjjUUb3UFN+7Y0tzYPjgAbxCFf1b1H+JA/NNQN4Tq8QaD/N5yfAJr/CrZIhIJcfGckAisyJMxfjNaIheaQTtvWXrbMtTNcu8aGLW67yoLzJ/vyc/vrWtgiu70EVhOSnSJg7fXmc0VXWLIpSgxTjwStf0SUVljX7mSdC6lifxzXFoRKPk+5l9lf16vTe1IydL3Acle0U7KBB9QeEmy//Kdiyp4cwvUwsxoPzDRt4lqx8Wd2ovc3WKdRbHIAA",
    },
    {
        id: "imd-booth-tablets",
        event: "imd",
        width: 1600,
        height: 1200,
        blurDataURL: "data:image/webp;base64,UklGRuQAAABXRUJQVlA4INgAAADwBQCdASoYABIAPtFgqU+oJSOiKAgBABoJQBYeAQOwFc5Guk53I2K9n16A/bG92AdKhLweurETAAD+2aJsV27dI05MDRsYOVd5XcQsfTLZPVJ2/X7ywkn1bRn5Cfp5HOhCVB0jLGVxkLyTaFosRKcZNWR30Xh+m+irVLFWT4VsdeIm6QIsLyA4LDDDHIwy0uoan7icc5N/X8XvFxg+7UJ/GJjedh7N0Z2MrqSP3M9uzpZwBhj+yDM644QwPzC/LgvfCEJ4gVofK5mY2eIdSdXhTUT2xmzEAAA=",
    },
    {
        id: "home-selfie",
        event: "home",
        width: 2000,
        height: 1500,
        blurDataURL: "data:image/webp;base64,UklGRsoAAABXRUJQVlA4IL4AAADQBACdASoYABIAPtFao02oJSMiKA1RABoJYwAALPWgsB+yy56uFe14K3zCxnsh4AD+kai4jMzYabbeSekbnn4/HHR3hOuPU7GGhy2D4Eiu0GNHVhcR+iKEttubCjrOCYQ9DP2aKo5LgMGO51U8LNYn7KQsKYz3B4GALIplX2KcDYyGleTeyk6uIe9dbPfG/4tN2Sxa3Eh7S5e6GdAezcPLCMsm7YDuj/suMdfYQvVi+wrf2HkP5LEZEwEHAAAA",
    },
    {
        id: "imd-booth-chat",
        event: "imd",
        width: 1200,
        height: 1600,
        blurDataURL: "data:image/webp;base64,UklGRt4AAABXRUJQVlA4INIAAABwBQCdASoSABgAPtFcqE4oJSQiKAqpABoJQBYfvwC7ACKMJ3sq3V5FXLyIeXC0PXSI9OQwAP4WsVJo/fefWSVGeGjUHb6xCUFGIHANHmiQa9sbGZezwSJtQYqfpK474X6ELJXNuSG1GMZciMl2nLX+UEP07QIaAVWorSI0MLfBaY+MREc828eKeNowN6LSDiR59KTQrprRVJeMAC4QRNvwjcpMFOB6mix/FoW7gq/0e/ttnjn/w9E2Uh0HXswSWCMXPTS3At7PAN4I+icF4ONkgAA=",
    },
    {
        id: "home-circle-chairs",
        event: "home",
        width: 2000,
        height: 1500,
        blurDataURL: "data:image/webp;base64,UklGRvYAAABXRUJQVlA4IOoAAACQBQCdASoYABIAPtFepE6oJSMiKAqpABoJZQC1CQdgvQV23lCxOmPNUM6qKexFBplzV3byAAD2RhTDdzKhJjIOFDuVXk7xqyXBpTrK9z6ipN2/X7ju3sDXrRmJXYXyu9fVAeM2qvmDkYdih3RNIihRODZe9GEOyfToq8S5C+fI+VPZ3wPeIKcTdiqE/FV7tOKeLaD2X/Oq3kzNKBFEvv9/1FBpXnm3z0IA5x3HRNt9gJ4weKXObaPJQ2WwOK6sJ/NQdJz/jzkHNCDPrM6GpJ+AocsbPrCY1KAOM9lr+Bm2L0GdzssUMF8AAAA=",
    },
    {
        id: "imd-slogan",
        event: "imd",
        width: 900,
        height: 1600,
        blurDataURL: "data:image/webp;base64,UklGRrgAAABXRUJQVlA4IKwAAACwAwCdASoNABgAPtFUo0uoJKMhsAgBABoJQBOgA4PFO0S+tyBBAAD+z1Wizy/JA/OpKZhm+ZgfJMCrwPkTqQ9Na9LlZjskMEex9HglYpqUByMk7F3aAgMuMezQWte+bg0cS7eWHDnv/5Qa/OtGTEu2xE49jh9Orce5wDa6NPJCjTpMozUpUr3Kj/YrDNE8ALaSaVXq5SMSdGZv+LD2vW6dcC/MebOV+nn+VXAA",
    },
    {
        id: "mwc-qr-code",
        event: "mwc-workshop",
        width: 2000,
        height: 1125,
        blurDataURL: "data:image/webp;base64,UklGRs4AAABXRUJQVlA4IMIAAACQBACdASoYAA4APtFUo0uoJKMhsAgBABoJYgCdIHGJ/i2Sl1UwVeHGJkdA7NAA/ury1mG/k+YZCW71Z9K0fmcDCmg6qNksQld5QY5pWVggPN58zUgW1/PyPHdIa4h/mpf/NInipHQ73WMxSUSAOfOmZNea9MZI4LwZA764XAma712B3FdUNjQnMjQU4Zc8Nl1o4Z7BNLFgdGFiqIHqJZ44O9OLAeM3btBgxjl9iGUVmhhW6j52dQLkSDh01atlASiAAA==",
    },
    {
        id: "appreciation-volunteer",
        event: "mwc-appreciation",
        width: 1200,
        height: 1600,
        blurDataURL: "data:image/webp;base64,UklGRt4AAABXRUJQVlA4INIAAAAwBQCdASoSABgAPtFUpU2oJCMiMBgIAQAaCWwAnQAJ+ouxaqJtVONvsH9XUsxpK+EugADou5FmCEYEwTh7m3VzcmqTGX3D0vlbg3vyyA5EBmHXgz6LEvb2x222ZWWYp8Z//ietgFUNkFgHyiZwz5KvCZiU/LYzHsgaEW50tpVdDk/Hs1zlwqJKoXYiVafZ0iFt+q9ZcDsO/fEJO6KlWjXCuNlxDmK3w8PrJ/8A0Bi6a8mLxMZRblljLHGnt9Dz8PWOUjTGRSG4cAbwg/EDQQnOAAA=",
    },
    {
        id: "home-whiteboard-tables",
        event: "home",
        width: 2000,
        height: 1500,
        blurDataURL: "data:image/webp;base64,UklGRoQAAABXRUJQVlA4IHgAAADQBACdASoYABIAPtFQo0woJCMiMBgMAQAaCWUAuwAPNjSF2m6KS5RSFxcPSHIfgADpDyvUlFTcATeTtvR1q5y41TTZCabDADhY5WCDAuFj48FGLbRfB4tTWrcrUS5o1szTRxto82W1agVTwEiVqgLG8WsFj1agAAA=",
    },
    {
        id: "mwc-explaining",
        event: "mwc-workshop",
        width: 2000,
        height: 1500,
        blurDataURL: "data:image/webp;base64,UklGRgoBAABXRUJQVlA4IP4AAAAQBgCdASoYABIAPtFgqU+oJSOiKAgBABoJQBOmUGZqIwigAcswbHy8Bfi7jL9AcKgiQES5JUNhtIAA/QK25PhheS9NU9zDlrDvwWdCZZndaov2VMIE4d4As6T71xpm9wo95k9PhczfSdZ6gQ/QtOO79hiOW5DXBl7DjEGLWbrB68nNyaLlPUPh8giLzIxS/GB4R56pDwzdcQ7JuM/8+f8nLInvgl2p+L5gdKa3FgZ9smvgAw4iQQVo8QtpxPX+q1TNFyZ5HdB/gbMA/l6vpBp95Cd/FagZPWm4R5y6cGChlrircaJk4eejDrsmNuRcmWFdDO+9wk5aSSpbvpAAAA==",
    },
    {
        id: "home-drawing-table",
        event: "home",
        width: 2000,
        height: 1500,
        blurDataURL: "data:image/webp;base64,UklGRtgAAABXRUJQVlA4IMwAAABQBQCdASoYABIAPtFepU6oJSMiKAqpABoJQBdmd8gxjv/lSASOmZ7hHpNi02QMrSUxugAA+OrxHrXwcSUhQJawEYcYD+DLB1t0eml7n8mSyZAy2JNBSkUk/R7W1YMQCggnpIDGItB6aum37f+LcQ8jmZnKkfik2BFIbRw/ZERsmSvhp/OR7lt780Hp3PEPP4Uhw2hHnQhwVhg3OXi/UlQ3UF8Ont2q0f/xQcwhk+xB55yf/Zl2mEL6BzCh2x2HawBcleLTFUVJ8mgAAAA=",
    },
    {
        id: "imd-certificate",
        event: "imd",
        width: 1600,
        height: 1200,
        blurDataURL: "data:image/webp;base64,UklGRugAAABXRUJQVlA4INwAAABQBQCdASoYABIAPtFgqE+oJSOiKAgBABoJQBdmXkS2oX/F/WaRinV3MEiT5L++Q2axPhAA/uPjCvDnsABHAq3kMP4iwums7X/CoSYZKLGGlB12dfHsRSa9kvfXQMyzTBE02U4i/RhHaOPCcKXW81AnoIurpCuwI31DFeOPGts9/Jq6NHttXwA7ALULhPSGGmJlAPAVAWOUSxfevVu7x2UgW6I+J755ifW1C1Q4RV1WBaUn8ye5HFUs9ugsY7LUaVkN3sXcztQzBK6ohYWsOc8qRbhCIoGg98R7ycAA",
    },
    {
        id: "mwc-poster-making",
        event: "mwc-workshop",
        width: 2000,
        height: 1500,
        blurDataURL: "data:image/webp;base64,UklGRgYBAABXRUJQVlA4IPoAAACwBQCdASoYABIAPtFgqE+oJSOiKAgBABoJQBOkHEk1RbDpvSMhQ3pfc0bqi4BXsOHxuwB8ycAA/tYpvkipV8AEGabaZmGTJ4UJYtxPhB1qq9/VBIay5ulSW2IRt1oOKsz7uu85giVN1urVTekxiAnhobI9S29BP4D+JlfmbfKVzxdWSzkHs5hZf+mT5SKcTK91xqT9ujS5MY6q1kdxTJmFfGxsyGzMOfNvISReH1jrXvGLBt7lAKJyqhJKUSSNV7QFOA6zbbpEfpYPMnvvVtF4Nj9aDKab1wtRfrO40ryZuUJRjeeYClzB6JJXvEI28ZvfaeE4YpGspAAA",
    },
    {
        id: "home-whiteboard-art",
        event: "home",
        width: 2000,
        height: 1500,
        blurDataURL: "data:image/webp;base64,UklGRrAAAABXRUJQVlA4IKQAAACQBACdASoYABIAPtFcp04oJSOiKAqpABoJQBOmWhguI/hRSWmlFh4tpXBmL4AA/pNLLC87bx91RmyhzqQRieVaXEnWrtV75zKENvKuY/exinF6Qye5thiDS5PHt4Blyx7fufoqVRGmRoq3zOdAdDDPFL+SBZrfbIQoyu8PEYEzJVp2PcvZ9AoyQ1dohC3IGFo4OKj8Os4ymjv6M0u2VhsdpwAAAA==",
    },
    {
        id: "appreciation-team",
        event: "mwc-appreciation",
        width: 1600,
        height: 1200,
        blurDataURL: "data:image/webp;base64,UklGRuYAAABXRUJQVlA4INoAAAAwBgCdASoYABIAPtFep0+oJKMiKAgBABoJYgCdMyX6V3AD8BdMZr3DXlZRkBOYNf3AKXJghizdhxwAAP5ouPT72UjzLB76+eP1ds6drCk1EVyCq0lVxWJmdO4Z9Qi/Evtvtl9S8epWnzvaP5w/TIYM1e27clQoNENHE9KNmcTT4bjkwaxcB4kULtqRdD/EimNvqOSHqFOScdezNdF1nuwclRrrUmJyeXhW7DnX2uZ4/jMCw/vjk629CLm6FY3Jz7011aGqu2jsFAuo7Ca4HYS2pBvbCKNWBHQQAA==",
    },
    {
        id: "mwc-laptop-lesson",
        event: "mwc-workshop",
        width: 2000,
        height: 1500,
        blurDataURL: "data:image/webp;base64,UklGRuAAAABXRUJQVlA4INQAAADwBACdASoYABIAPtFepE6oJSMiKAqpABoJbACsAYzQTZ+JWnn0mARmF0XEUyP1peQA/u9NvyI//L7wyoJcyDqNfNdDFktWLN/gWoxmYVJIKrNy1/Pdf3Qv47iBT1ChhJ4zt7GYniT6yeed799Og/W3lssCvnM70tvnRXNV2iCm7GW9YoFN0dNbCXQ8MvdFGgQYNRoW/GkXpeypF0yBL2W/pibwLJ8cUgkXWQ+ujOlrVPuYUIVA2+yt5FqcdMP8Rofu8xac6tyhf9LWffvgze2GhggAAA==",
    },
    {
        id: "imd-map-marking",
        event: "imd",
        width: 900,
        height: 1600,
        blurDataURL: "data:image/webp;base64,UklGRsIAAABXRUJQVlA4ILYAAAAwBACdASoNABgAPtFWo0uoJKMhsAgBABoJQAO0rb4AN9nHu9O7ywQw0AAA/nVjgGBiFYOvFaBaCXazBewpPRvYVbYuRw8wtKSDr2k9ASY7SIa51sguIUGXaRZDvsdWAFXVYADy5/fTLQ9UHFYwW7BauLU1jp/Iy9wfD7o7tWqzNlrj9Bfdmc1q4HF69pcplfcOEijJGOJL7yV/qFVyhGmzJMiVvlRddkdcev8eEFJgkzAfUAAAAA==",
    },
    {
        id: "home-pointing",
        event: "home",
        width: 1500,
        height: 2000,
        blurDataURL: "data:image/webp;base64,UklGRtwAAABXRUJQVlA4INAAAAAQBQCdASoSABgAPtFUpk2oJCOiMBgIAQAaCWMAsOwQ6516mNDc9xvbsVo604ZaFx04AP7DPOhwQ0ELHUsrL+5IObS/TXnbld0kTCntEI6ipAx4pOVZWVMpzsjyLKHZVRhC8zBIHZuWSquY3Qlnkto/xiHNfe7BI4TuebId6Syrpx2lI74VPvCqUCSecNRT2RLRfU8Iyie8CLu8gpuRG218PV+xC8Vh+zNOKLwYE6hmX/M+5SWPP+JKis9cDO6vwJ8yyLrMRuxAuivw6RYdQAAA",
    },
    {
        id: "mwc-room",
        event: "mwc-workshop",
        width: 2000,
        height: 1500,
        blurDataURL: "data:image/webp;base64,UklGRtoAAABXRUJQVlA4IM4AAABwBQCdASoYABIAPtFepE6oJSMiKAqpABoJZQC2yYyURHJU0z44lCk2YUcv1xamh6qDvGAAAPsblFI87lwsxYhMoq+FDaNA0qTPqEIL60hKC/fXt+7qLBD8dl6eeFC/sc2Iv+ZQxBCyHLqFoeuBElm0Y+9nlUQmdGdnb5/ofHdGY9Trt+OGkuI7YvtDsxBWp+em96YCDYRf713bXuihEi1kUuSaFSJ90QibLlVtJHd+4AUmt6hdTnNzXrdgwCABGZgza0wmIpws02NcECKAAA==",
    },
    {
        id: "imd-explaining",
        event: "imd",
        width: 1200,
        height: 1600,
        blurDataURL: "data:image/webp;base64,UklGRuoAAABXRUJQVlA4IN4AAABQBQCdASoSABgAPtFcqE4oJSQiKAqpABoJYgCADCcgOW/9h2YeoQeKSuxoyDwNNItsPAAA/qZGDqWWiZ5lPruCnBmOCwWJ+9B+kyXtvraXjVGDRA/sMiECe2hRWA56YHDuqg5O8qY68k1YTCu6QKwTcDbQNHHgHZ8LK73Qcaiw7a3+03jCUE9OqtX2AKaA4q8MGb90CHmsTMjBVyyQCcfSqsEvHzMwKqpVkcEQw4/utruugiQsaAeACNcDqaIiYsx55Uk4RIwqfb1Y2MX9sB7WN06AE1YmyA3qL+l0AAA=",
    },
    {
        id: "home-title-slide",
        event: "home",
        width: 2000,
        height: 1250,
        blurDataURL: "data:image/webp;base64,UklGRtYAAABXRUJQVlA4IMoAAADQBACdASoYAA8APtFUo0uoJKMhsAgBABoJYgCdMoMpA0iJi2OrDK/o/+Xv3A2GAADciJVacks9+/6ed8vFeFPeyEsQwpK/B6u/RnsPyXlKqvM27lUyLUe1Km3+tUIUKBuK4aYWU783fK9Dth2IciiZ1okWLCcAPKyYyBHEBVdmgdYIgL8aFUNBUratbMIk6Vfv+QewuhpJV7MP0eSZ/u2GWqSGwjEfSu/Eyo4rQObVgHMUuGugmfhzpj2Jpp1Nw9BPUxEJvnTO4AAA",
    },
    {
        id: "mwc-slides",
        event: "mwc-workshop",
        width: 2000,
        height: 1125,
        blurDataURL: "data:image/webp;base64,UklGRs4AAABXRUJQVlA4IMIAAACQBACdASoYAA4APtFUo0uoJKMhsAgBABoJbACdAYvW30cwGXRRCxt3A+iY+owA/rfyCUtOjG44Y7dgfK3EQgHvp4+pKPhkXaJwuqoRMZrZ1kass5Ytv0/twgexF+BO1z14MNiJySiuAnG2QYtIFsxGEvudMb2Lfidg+xsM1L2l1epgCNmke5MXLpl54vJ8Apb8WfxLTiQqKXGoaVhZ/I4z4gVO23SD33Ko7fbqcdd41N7wLeAtlLgqSGX+jgZLK9IAAA==",
    },
];

export const outreachPhotoSrc = (photo: OutreachPhoto) => `/assets/outreach/${photo.id}.webp`;
