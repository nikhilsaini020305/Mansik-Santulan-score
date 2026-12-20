(() => {
    "use strict";

    // ==========================================
    // 1. API Configuration
    // ==========================================

    // Local Server
    const API_BASE = "https://mansik-santulan-score-la00.onrender.com";

    // Render Server
    // const API_BASE = "https://mansik-santulan-score-suyq.onrender.com";


    // ==========================================
    // 2. HTML Elements
    // ==========================================

    const form = document.getElementById("predict-form");

    const submitBtn = document.getElementById("submit-btn");
    const resetBtn = document.getElementById("reset-btn");
    const errorRetryBtn = document.getElementById("error-retry-btn");

    const stateIdle = document.getElementById("state-idle");
    const stateLoading = document.getElementById("state-loading");
    const stateResult = document.getElementById("state-result");
    const stateError = document.getElementById("state-error");

    const scoreNumberEl = document.getElementById("score-number");
    const scoreBandEl = document.getElementById("score-band");
    const scoreContextEl = document.getElementById("score-context");

    const gaugeFill = document.getElementById("gauge-fill");

    const errorLabelEl = document.getElementById("error-label");
    const errorCopyEl = document.getElementById("error-copy");

    const GAUGE_ARC_LENGTH = 314;


    // ==========================================
    // 3. Draw Gauge
    // ==========================================

    function drawTicks() {

        document.querySelectorAll(".gauge-ticks").forEach((g) => {

            g.innerHTML = "";

            const cx = 120;
            const cy = 140;
            const rOuter = 100;
            const rInner = 90;

            for (let i = 0; i <= 10; i += 2) {

                const angle = Math.PI - (i / 10) * Math.PI;

                const x1 = cx + rOuter * Math.cos(angle);
                const y1 = cy - rOuter * Math.sin(angle);

                const x2 = cx + rInner * Math.cos(angle);
                const y2 = cy - rInner * Math.sin(angle);

                const line = document.createElementNS(
                    "http://www.w3.org/2000/svg",
                    "line"
                );

                line.setAttribute("x1", x1.toFixed(1));
                line.setAttribute("y1", y1.toFixed(1));

                line.setAttribute("x2", x2.toFixed(1));
                line.setAttribute("y2", y2.toFixed(1));

                g.appendChild(line);
            }
        });
    }

    drawTicks();


    // ==========================================
    // 4. Stress Level Selection
    // ==========================================

    const segGroup = document.getElementById("stress_level_group");

    const stressHiddenInput =
        document.getElementById("stress_level");

    segGroup.querySelectorAll(".seg-btn").forEach((btn) => {

        btn.addEventListener("click", () => {

            segGroup.querySelectorAll(".seg-btn").forEach((b) => {
                b.classList.remove("active");
            });

            btn.classList.add("active");

            stressHiddenInput.value = btn.dataset.value;

            clearFieldError(stressHiddenInput);
        });
    });


    // ==========================================
    // 5. Error Handling Functions
    // ==========================================

    function fieldWrapper(input) {
        return input?.closest(".field");
    }


    function setFieldError(input, message) {

        const wrap = fieldWrapper(input);

        if (!wrap) return;

        wrap.classList.add("field-error");

        const msgEl = wrap.querySelector(".error-msg");

        if (msgEl) {
            msgEl.textContent = message;
        }
    }


    function clearFieldError(input) {

        const wrap = fieldWrapper(input);

        if (!wrap) return;

        wrap.classList.remove("field-error");

        const msgEl = wrap.querySelector(".error-msg");

        if (msgEl) {
            msgEl.textContent = "";
        }
    }


    function clearAllErrors() {

        form.querySelectorAll(".field").forEach((field) => {
            field.classList.remove("field-error");
        });

        form.querySelectorAll(".error-msg").forEach((msg) => {
            msg.textContent = "";
        });
    }


    // ==========================================
    // 6. Collect Form Data
    // ==========================================

    function collectPayload() {

        const fd = new FormData(form);

        function getNumber(name) {

            const value = fd.get(name);

            if (value === null || value.trim() === "") {
                return NaN;
            }

            return Number(value);
        }

        return {

            Age: getNumber("age"),

            Gender: fd.get("gender") || "",

            Country: (fd.get("country") || "").trim(),

            Academic_Level:
                fd.get("academic_level") || "",

            Most_Used_Platform:
                fd.get("most_used_platform") || "",

            Purpose_Of_Use:
                fd.get("purpose_of_use") || "",

            Avg_Daily_Usage_Hours:
                getNumber("avg_daily_usage_hours"),

            Daily_Unlocks:
                getNumber("daily_unlocks"),

            Study_Hours:
                getNumber("study_hours"),

            Physical_Activity_Hours:
                getNumber("physical_activity_hours"),

            Sleep_Hours_Per_Night:
                getNumber("sleep_hours_per_night"),

            Stress_Level:
                fd.get("stress_level") || ""
        };
    }


    // ==========================================
    // 7. Input Validation
    // ==========================================

    function validate(payload) {

        const errors = [];

        const numericChecks = [

            ["Age", 10, 100],

            ["Avg_Daily_Usage_Hours", 0, 24],

            ["Daily_Unlocks", 0, Infinity],

            ["Study_Hours", 0, 24],

            ["Physical_Activity_Hours", 0, 2],

            ["Sleep_Hours_Per_Night", 0, 24]
        ];


        numericChecks.forEach(([key, min, max]) => {

            const input = document.getElementById(
                key.toLowerCase()
            );

            const value = payload[key];

            if (!Number.isFinite(value)) {

                errors.push([
                    input,
                    "This field is required."
                ]);

            } else if (value < min || value > max) {

                const message = max === Infinity
                    ? `Minimum value is ${min}.`
                    : `Value must be between ${min} and ${max}.`;

                errors.push([input, message]);

            } else if (
                ["Age", "Daily_Unlocks"].includes(key) &&
                !Number.isInteger(value)
            ) {

                errors.push([
                    input,
                    "Please enter a whole number."
                ]);
            }
        });


        const textFields = [

            "Gender",

            "Country",

            "Academic_Level",

            "Most_Used_Platform",

            "Purpose_Of_Use",

            "Stress_Level"
        ];


        textFields.forEach((key) => {

            const input = document.getElementById(
                key.toLowerCase()
            );

            if (!payload[key] || !payload[key].trim()) {

                errors.push([
                    input,
                    "Please select or enter a value."
                ]);
            }
        });

        return errors;
    }


    // ==========================================
    // 8. Change UI State
    // ==========================================

    function showState(name) {

        const states = {

            idle: stateIdle,

            loading: stateLoading,

            result: stateResult,

            error: stateError
        };

        Object.entries(states).forEach(([key, element]) => {

            if (!element) return;

            element.hidden = key !== name;

            if (key === name) {
                element.style.removeProperty("display");
            } else {
                element.style.display = "none";
            }
        });
    }


    // ==========================================
    // 9. Submit Button Loading
    // ==========================================

    function setSubmitting(isSubmitting) {

        submitBtn.disabled = isSubmitting;

        submitBtn.setAttribute(
            "aria-busy",
            String(isSubmitting)
        );

        submitBtn.classList.toggle(
            "loading",
            isSubmitting
        );
    }


    // ==========================================
    // 10. Display Prediction Result
    // ==========================================

    function renderResult(score) {

        showState("result");

        scoreNumberEl.textContent = score.toFixed(2);

        const gaugeScore = Math.max(
            0,
            Math.min(10, score)
        );

        const percentage = gaugeScore / 10;

        const offset =
            GAUGE_ARC_LENGTH * (1 - percentage);

        if (gaugeFill) {

            gaugeFill.style.strokeDasharray =
                String(GAUGE_ARC_LENGTH);

            gaugeFill.style.strokeDashoffset =
                String(GAUGE_ARC_LENGTH);

            gaugeFill.style.transition =
                "stroke-dashoffset 1.2s ease";

            requestAnimationFrame(() => {

                requestAnimationFrame(() => {

                    gaugeFill.style.strokeDashoffset =
                        String(offset);
                });
            });
        }

        if (scoreBandEl) {

            scoreBandEl.textContent =
                "Predicted Score";
        }

        if (scoreContextEl) {

            scoreContextEl.textContent =
                "This is a machine learning prediction based on your inputs. It is not a clinical diagnosis.";
        }
    }


    // ==========================================
    // 11. Display Error
    // ==========================================

    function renderError(label, message) {

        errorLabelEl.textContent = label;

        errorCopyEl.textContent = message;

        showState("error");
    }


    // ==========================================
    // 12. FastAPI 422 Validation Errors
    // ==========================================

    function applyServerValidationErrors(detail) {

        if (!Array.isArray(detail)) {
            return;
        }

        detail.forEach((err) => {

            const field = Array.isArray(err.loc)
                ? String(
                    err.loc[err.loc.length - 1]
                ).toLowerCase()
                : null;

            const input = field
                ? document.getElementById(field)
                : null;

            if (input) {

                setFieldError(
                    input,
                    err.msg || "Invalid input."
                );
            }
        });
    }


    // ==========================================
    // 13. Submit Form and Call FastAPI
    // ==========================================

    form.addEventListener("submit", async (e) => {

        e.preventDefault();

        clearAllErrors();

        const payload = collectPayload();

        const clientErrors = validate(payload);


        // Check validation before sending data

        if (clientErrors.length > 0) {

            clientErrors.forEach(([input, message]) => {

                if (input) {
                    setFieldError(input, message);
                }
            });

            clientErrors[0][0]?.focus();

            renderError(
                "Check your inputs",
                clientErrors[0][1]
            );

            return;
        }


        setSubmitting(true);

        showState("loading");


        try {

            // Send data to FastAPI

            const response = await fetch(
                `${API_BASE}/predict`,
                {
                    method: "POST",

                    headers: {
                        "Content-Type": "application/json",
                        "Accept": "application/json"
                    },

                    body: JSON.stringify(payload)
                }
            );


            const data = await response.json().catch(
                () => null
            );

            console.log(
                "Response Status:",
                response.status
            );


            // Handle 422 Error

            if (response.status === 422) {

                const detail = data?.detail;

                applyServerValidationErrors(detail);

                const message = Array.isArray(detail)
                    ? detail.map((err) => {

                        const field =
                            err.loc?.at(-1) || "Input";

                        return `${field}: ${err.msg}`;

                    }).join(" | ")
                    : "Please check your input values.";

                console.error(
                    "Validation Error:",
                    message
                );

                renderError(
                    "Validation Error",
                    message
                );

                return;
            }


            // Handle other server errors

            if (!response.ok) {

                const message =
                    typeof data?.detail === "string"
                        ? data.detail
                        : `Server error ${response.status}`;

                renderError(
                    "Prediction Failed",
                    message
                );

                return;
            }


            // Get prediction from FastAPI

            const prediction =
                data?.predict_mental_health_score;


            // Check prediction datatype

            if (!Number.isFinite(prediction)) {

                renderError(
                    "Invalid Response",
                    "Prediction score is missing or invalid."
                );

                return;
            }


            // Display result

            renderResult(prediction);

        } catch (error) {

            console.error("API Error:", error);

            renderError(
                "Server Connection Failed",
                `Could not connect to ${API_BASE}. Please check your server and internet connection.`
            );

        } finally {

            setSubmitting(false);
        }
    });


    // ==========================================
    // 14. Clear Errors While Typing
    // ==========================================

    form.querySelectorAll("input, select").forEach((el) => {

        el.addEventListener("input", () => {
            clearFieldError(el);
        });

        el.addEventListener("change", () => {
            clearFieldError(el);
        });
    });


    // ==========================================
    // 15. Reset Button
    // ==========================================

    resetBtn.addEventListener("click", (e) => {

        e.preventDefault();

        form.reset();

        clearAllErrors();

        stressHiddenInput.value = "";

        segGroup.querySelectorAll(".seg-btn").forEach((btn) => {

            btn.classList.remove("active");
        });

        if (gaugeFill) {

            gaugeFill.style.strokeDashoffset =
                String(GAUGE_ARC_LENGTH);
        }

        showState("idle");
    });


    // ==========================================
    // 16. Retry Button
    // ==========================================

    errorRetryBtn.addEventListener("click", (e) => {

        e.preventDefault();

        showState("idle");
    });


    // ==========================================
    // 17. Initial State
    // ==========================================

    form.noValidate = true;

    showState("idle");

})();