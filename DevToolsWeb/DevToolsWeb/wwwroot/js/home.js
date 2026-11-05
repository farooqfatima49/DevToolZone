
(() => {
    "use strict";

    function initializeDevToolsHome() {
        const home = document.querySelector(".dw-home");

        if (!home || home.dataset.initialized === "true") {
            return;
        }

        home.dataset.initialized = "true";

        const searchInput = home.querySelector("#dwToolSearch");
        const filterButtons = [
            ...home.querySelectorAll(".dw-filter")
        ];
        const toolCards = [
            ...home.querySelectorAll(".dw-tool-card")
        ];
        const noResults = home.querySelector("#dwNoResults");
        const resetButton = home.querySelector("#dwResetSearch");

        let activeCategory = "all";

        // ----------------------------------------
        // SCROLL REVEAL ANIMATIONS
        // ----------------------------------------

        const revealElements = [
            ...home.querySelectorAll(".dw-reveal")
        ];

        const reducedMotion = window.matchMedia(
            "(prefers-reduced-motion: reduce)"
        ).matches;

        if ("IntersectionObserver" in window && !reducedMotion) {
            const observer = new IntersectionObserver(
                entries => {
                    entries.forEach(entry => {
                        if (!entry.isIntersecting) {
                            return;
                        }

                        entry.target.classList.add("is-visible");
                        observer.unobserve(entry.target);
                    });
                },
                {
                    threshold: 0.12,
                    rootMargin: "0px 0px -35px 0px"
                }
            );

            // Enable the hidden starting state only when
            // the observer is ready to reveal each element.
            home.classList.add("dw-motion-ready");

            revealElements.forEach(element => {
                const rect = element.getBoundingClientRect();

                if (rect.top < window.innerHeight * 0.95) {
                    element.classList.add("is-visible");
                } else {
                    observer.observe(element);
                }
            });
        } else {
            revealElements.forEach(element => {
                element.classList.add("is-visible");
            });
        }

        // ----------------------------------------
        // TOOL SEARCH AND CATEGORY FILTERS
        // ----------------------------------------

        function filterTools() {
            const query = (searchInput?.value || "")
                .trim()
                .toLowerCase();

            let visibleCount = 0;

            toolCards.forEach(card => {
                const category = (
                    card.dataset.category || ""
                ).toLowerCase();

                const searchableText = (
                    (card.dataset.search || "") + " " +
                    card.textContent
                ).toLowerCase();

                const matchesCategory =
                    activeCategory === "all" ||
                    category === activeCategory;

                const matchesSearch =
                    query.length === 0 ||
                    searchableText.includes(query);

                const isVisible =
                    matchesCategory && matchesSearch;

                card.classList.toggle(
                    "is-filtered-out",
                    !isVisible
                );

                if (isVisible) {
                    visibleCount++;
                }
            });

            if (noResults) {
                noResults.hidden = visibleCount > 0;
            }
        }

        filterButtons.forEach(button => {
            button.addEventListener("click", () => {
                activeCategory =
                    button.dataset.filter || "all";

                filterButtons.forEach(filterButton => {
                    const isActive =
                        filterButton === button;

                    filterButton.classList.toggle(
                        "active",
                        isActive
                    );

                    filterButton.setAttribute(
                        "aria-pressed",
                        String(isActive)
                    );
                });

                filterTools();
            });
        });

        searchInput?.addEventListener(
            "input",
            filterTools
        );

        // ----------------------------------------
        // RESET SEARCH
        // ----------------------------------------

        function resetSearch() {
            if (searchInput) {
                searchInput.value = "";
            }

            activeCategory = "all";

            filterButtons.forEach(button => {
                const isActive =
                    button.dataset.filter === "all";

                button.classList.toggle(
                    "active",
                    isActive
                );

                button.setAttribute(
                    "aria-pressed",
                    String(isActive)
                );
            });

            filterTools();
            searchInput?.focus();
        }

        resetButton?.addEventListener(
            "click",
            resetSearch
        );

        // Initial state
        filterTools();
    }

    if (document.readyState === "loading") {
        document.addEventListener(
            "DOMContentLoaded",
            initializeDevToolsHome,
            { once: true }
        );
    } else {
        initializeDevToolsHome();
    }
})();
