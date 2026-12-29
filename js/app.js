      // REPLACE THIS STRING WITH YOUR DEPLOYED APPS SCRIPT WEB APP URL // GoogleSheets: NamazTime_gthbPWA-2_project
      const API_URL = "https://script.google.com/macros/s/AKfycbznuarW_UGUZyZKuapdjhtSlIkC1ut71CfsOq0h1XvGmG02R6vaZB_Vf9JXFkD3xaosVw/exec";
      const USE_YEAR_CACHE = true;
      const YEAR_CACHE_KEY = "prayerCache_year";
      const ARCHIVE_CACHE_KEY = "hijriArchive_years";

      let yearData = null;

      const ASR_METHOD = {
          HANAFI: "hanafi",
          SHAAFII: "shaafii"
      };
      
      let personalSettings = loadPersonalSettings();
      let tempPrayerSettings = null;
      
      const MIN_OFFSET=-30;
      const MAX_OFFSET=30;
      
      function startClock() {
        setInterval(() => {
          const now = new Date();
          document.getElementById('full-clock').innerText = now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
          document.getElementById('live-g').innerText = now.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
        }, 1000);
      }

      window.onload = async () => {
        startClock();
        document.getElementById('datePicker').valueAsDate = new Date();
        updatePersonalBanner();
        const hubButton = document.getElementById("controlHubBtn");
        const hubMenu = document.getElementById("controlHubMenu");

            hubButton.addEventListener("click", function(e){
                e.stopPropagation();
                hubMenu.classList.toggle("show");
                hubButton.classList.toggle("open");
            });
            document.addEventListener("click", function(){
                hubMenu.classList.remove("show");
                hubButton.classList.remove("open");
            });
            hubMenu.addEventListener("click", function(e){
              e.stopPropagation();
             });
        if (USE_YEAR_CACHE) {
          yearData = await fetchWholeYear();
          renderDayData(yearData, new Date());
/*   removed temporarily to check hijrimonth returns 7
            localStorage.setItem("hijriSettingsMarker", JSON.stringify({
                moonSighted: yearData.sightDate,
                hijriMonth: yearData.hijriMonth,
                hijriMonthName: yearData.hijriMonth,
                hijriYear: yearData.hijri.split(" ").pop()
            }));
 */        
        } else {
        } 
        
        // Automatically registers the background service worker script
        if ('serviceWorker' in navigator) {
          navigator.serviceWorker.register('./sw.js')
              .then((registration) => {
                  console.log("Service Worker registered successfully!");
                  // Ask the browser to check for a newer SW
                  registration.update();                  
                let refreshing = false;
                  navigator.serviceWorker.addEventListener('controllerchange', () => {
                      if (!refreshing) {
                          console.log("New Service Worker has taken control. Reloading...");
                          refreshing = true;
                          window.location.reload();
                      }
                   });
              })
              .catch((err) => {
                  console.error("Service Worker registration failed:", err);
              });
              }
          // Hidden administrator access - long press only
                let adminPressTimer = null;
                const adminArea = document.getElementById("adminTouchArea");
                if(adminArea){
                    const startPress = () => {
                        adminPressTimer = setTimeout(() => {
                            window.location.replace("./admin.html");
                        }, 3000);
                    };
                    const cancelPress = () => {
                        clearTimeout(adminPressTimer);
                        adminPressTimer = null;                    };
                    adminArea.addEventListener("mousedown", startPress);
                    adminArea.addEventListener("mouseup", cancelPress);
                    adminArea.addEventListener("mouseleave", cancelPress);
                    adminArea.addEventListener("touchstart", startPress);
                    adminArea.addEventListener("touchend", cancelPress);
                    adminArea.addEventListener("touchcancel", cancelPress);   }
        
      setTimeout(() => {
            checkForUpdates();
        }, 500);
      setTimeout(() => {
            checkHijriSettings();
        }, 500);
      setInterval(() => {
            checkHijriSettings();
      }, 5 * 60 * 1000);
      setTimeout(() => {
          refreshArchiveSilently();
            }, 1000);   
       updatePersonalBanner();        
      };

function showDialog(icon, title, message){
    document.getElementById("dialogIcon").textContent = icon;
    document.getElementById("dialogTitle").textContent = title;
    document.getElementById("dialogMessage").textContent = message;
    document.getElementById("appDialog").style.display = "flex";
}

function closeDialog(e){
    if(e && e.target !== document.getElementById("appDialog"))
        return;
    document.getElementById("appDialog").style.display = "none";}
    document.addEventListener("keydown", function(e){
    if(e.key === "Escape"){ closeDialog(); }

});
      
function adjustInterval(start, end, offsetMinutes) {
    return {
        start: adjustTime(start, offsetMinutes),
        end: adjustTime(end, offsetMinutes)
    };
}

function getPersonalisedDayData(dayData) {
    const d = JSON.parse(JSON.stringify(dayData));
    const offset = Number(personalSettings.locationOffset);
    //
    // MORNING PRAYERS
    //
    d.subhe_sadiq = adjustTime(dayData.subhe_sadiq, -offset);
    d.fajr_start   = adjustTime(dayData.fajr_start, -offset);
    //
    // SUNRISE (INTERVAL)
    //
    const sunrise = adjustInterval(dayData.sunrise_start, dayData.sunrise_end, -offset);
    d.sunrise_start = sunrise.start;
    d.sunrise_end   = sunrise.end;
    //
    // ZAWAAL (NO CHANGE)
    //
    d.zawaal_start = dayData.zawaal_start;
    d.zawaal_end   = dayData.zawaal_end;
    //
    // ASR
    //
    let asr = adjustTime(dayData.asr_start, -offset);

    if (personalSettings.asrMethod === ASR_METHOD.SHAAFII) {
        asr = adjustTime(asr, -60);    }
    d.asr_start = asr;
    //
    // EVENING PRAYERS
    //
    d.maghrib_start = adjustTime(dayData.maghrib_start, offset);
    d.esha_start    = adjustTime(dayData.esha_start, offset);
    //
    // SUNSET (INTERVAL)
    //
    const sunset = adjustInterval( dayData.sunset_start, dayData.sunset_end, offset);
    d.sunset_start = sunset.start;
    d.sunset_end   = sunset.end;
    return d;
}

function savePersonalSettings(settings) {
    localStorage.setItem( "personalPrayerSettings", JSON.stringify(settings));
}

function loadPersonalSettings(){
    const saved = localStorage.getItem("personalPrayerSettings");
    if(saved){
        try{
            const data = JSON.parse(saved);
            return {
                locationOffset:
                    Number(data.locationOffset) || 0,
                asrMethod:
                    data.asrMethod || ASR_METHOD.HANAFI
            };
        }
        catch(e){
            console.warn(
                "Invalid prayer settings. Resetting."
            );
        }
    }
    return {
        locationOffset:0,
        asrMethod:ASR_METHOD.HANAFI
    };
}

 function updatePersonalBanner(){
    const banner =
        document.getElementById("personalBanner");
    if(!banner) return;
    const offsetText =
        personalSettings.locationOffset === 0
        ?
        "None"
        :
        (
            personalSettings.locationOffset > 0
            ?
            "+" + personalSettings.locationOffset + " min"
            :
            personalSettings.locationOffset + " min"
        );
    const asrText =
        personalSettings.asrMethod === ASR_METHOD.HANAFI
        ?
        "Hanafi (Default)"
        :
        "Shaafi' / Hanbali";
    banner.style.display="block";
    banner.innerHTML = `
    ⚙️ <b>Prayer Calculation Settings</b>
    <br><br>
    <b>Datebase:</b><br>
    Official Jummah Masjid's Timetable
    <br>
    Last Updated: Ramadaan 1446/2024
    <br><br>
    <b>Location Offset:</b><br>
    ${offsetText}
    <br><br>
    <b>Asr Method:</b><br>
    ${asrText}
    `;
}
      
function resetTempSettings(){
    if(!tempPrayerSettings) return;
    tempPrayerSettings = {
        locationOffset:0,
        asrMethod:ASR_METHOD.HANAFI
    };
    updatePrayerSettingsDialog();
}

function refreshPrayerView() {
    const picker = document.getElementById("datePicker");
    const targetDate =
        picker.value
        ? new Date(picker.value + "T00:00:00")
        : new Date();
    renderDayData(yearData, targetDate);
    updatePersonalBanner();
}

function changeTempOffset(step){
    if(!tempPrayerSettings) return;
    tempPrayerSettings.locationOffset += step;
    if(tempPrayerSettings.locationOffset < MIN_OFFSET)
        tempPrayerSettings.locationOffset = MIN_OFFSET;
    if(tempPrayerSettings.locationOffset > MAX_OFFSET)
        tempPrayerSettings.locationOffset = MAX_OFFSET;
    updatePrayerSettingsDialog();
}      

function changeTempAsr(value){
    if(!tempPrayerSettings) return;
    tempPrayerSettings.asrMethod=value;
    updatePrayerSettingsDialog();
}

function openPrayerSettings(){
    closeControlHub();
    tempPrayerSettings = {locationOffset: personalSettings.locationOffset,
        asrMethod: personalSettings.asrMethod };
    document.getElementById("prayerSettingsModal")
        .style.display="flex";
    updatePrayerSettingsDialog();
}

      
function savePrayerSettings(){
    if(!tempPrayerSettings) return;
    personalSettings = {locationOffset: tempPrayerSettings.locationOffset,
        asrMethod: tempPrayerSettings.asrMethod };
    savePersonalSettings(personalSettings);
    refreshPrayerView();
    updatePersonalBanner();
    closePrayerSettings();
    console.log("Prayer settings saved", personalSettings );
}
      
function closePrayerSettings(){
    tempPrayerSettings=null;
    document.getElementById("prayerSettingsModal")
        .style.display="none";
}
      
function closeControlHub(){
    const menu = document.getElementById("controlHubMenu");
    const btn  = document.getElementById("controlHubBtn");
    if(menu){
        menu.classList.remove("show");
    }
    if(btn){
        btn.classList.remove("open");
    }
}
   
function getLocalDateString() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

function handleDateChange() {
  const p = document.getElementById('datePicker');
  const t = getLocalDateString();
  const btn = document.getElementById('todayBtn');
  
  if (p.value !== t) {
    btn.classList.add('active');
    const selDate = new Date(p.value + 'T00:00:00');
    const day = selDate.getDate();
    const month = selDate.toLocaleDateString('en-GB', { month: 'short' }).toUpperCase();
    document.getElementById('search-lbl').innerText = day + " " + month;
  } else {
    btn.classList.remove('active');
    document.getElementById('search-lbl').innerText = "";
  }
  renderDayData(
      yearData,
      new Date(p.value+'T00:00:00')
  );
}
      
function toggleModal(show) {
  const modal = document.getElementById('m');
  const header = document.querySelector('.header-block');
  
  if (show) {
    // 1. Slide header up out of view
    header.classList.add('hidden');
    // 2. Show the modal window overlay
    modal.style.display = 'flex';
  } else {
    // 1. Slide header back down into view
    header.classList.remove('hidden');
    // 2. Hide the modal window overlay
    modal.style.display = 'none';
  }
}
      
function resetToToday() {
  document.getElementById('datePicker').valueAsDate = new Date();
  handleDateChange();
}

async function fetchWholeYear() {
    const cache = localStorage.getItem(YEAR_CACHE_KEY);
    if (cache) {
        const parsed = JSON.parse(cache);
        if (!localStorage.getItem("hijriAnchorGregorian")) {
            localStorage.setItem("hijriAnchorGregorian", getLocalDateString() );
            localStorage.setItem("hijriAnchorString", parsed.data.hijri ); }
        console.log("Using whole-year cache");
        return parsed.data;    }
    console.log("Downloading whole year");
    const response = await fetch(`${API_URL}?year=true`);
    const data = await response.json();
    localStorage.setItem(  YEAR_CACHE_KEY, JSON.stringify({lastSync: Date.now(), data: data})
    );
    // After fetching fresh year data
    localStorage.setItem("hijriAnchorGregorian", getLocalDateString());
    localStorage.setItem("hijriAnchorString", data.hijri);
  
    return data;
}
      
async function checkForUpdates() {
    console.log("Checking for newer backend data...");
    try {
        const response = await fetch(`${API_URL}?year=true`);
        const latest = await response.json();
        const cache = JSON.parse(localStorage.getItem(YEAR_CACHE_KEY));
        if (!cache) {
            console.log("No cache found.");
            return;
        }
        console.log("Comparing cache with backend...");
      
        const cachedString = JSON.stringify(cache.data);
        const latestString = JSON.stringify(latest);
      
        if (cachedString === latestString) {
            console.log("Cache is already up to date.");
        } else {
                console.log("New data detected. Updating cache...");
            
                // Save new year cache
                localStorage.setItem( YEAR_CACHE_KEY, JSON.stringify({ lastSync: Date.now(), data: latest
                    })
                );            
/* removed temporarily to check hijri anchor dates- thur 17 Dec 2026 : 11:10
                // 🔥 IMPORTANT: reset Hijri anchor to the new official date
                localStorage.setItem("hijriAnchorGregorian", getLocalDateString() );            
                localStorage.setItem("hijriAnchorString", latest.hijri);  
*/
                // Update in-memory copy
                yearData = latest;
            
                // Refresh screen
                renderDayData(yearData);
            
                console.log("Hijri anchor updated:", latest.hijri);
                console.log("Screen refreshed with latest data.");
            }
      } catch (err) {
        console.error(err);
        }
  }
      
      // Updated to handle standard fetch operations and record offline anchors

async function checkHijriSettings() {

    try {
        const response = await fetch(`${API_URL}?action=getSettings`);
        const settings = await response.json();

        if (!settings || settings.error) return;

        const newMarker = JSON.stringify({
            moonSighted: settings.moonSighted,
            hijriMonth: settings.hijriMonth,
            hijriMonthName: settings.hijriMonthName,
            hijriYear: settings.hijriYear,
            nextNewMoon: settings.nextNewMoon
        });

        const oldMarker = localStorage.getItem("hijriSettingsMarker");

        // First run: establish the current settings
        if (!oldMarker) {
            localStorage.setItem("hijriSettingsMarker", newMarker);
            console.log("Hijri settings marker initialized.");
            renderDayData(yearData);
            return;
        }

        // Nothing changed
        if (newMarker === oldMarker) {
            return;
        }

        console.log("New Hijri settings detected.");
     
      // Moon-sighted date → first Gregorian day of new Hijri month
      const firstDayStr = getFirstHijriDayFromMoonDate(settings.moonSighted);
      
      if (!firstDayStr) {
          console.error("Invalid Moon Sighted Date:", settings.moonSighted);
          return;
      }
 /*    
        // Moon-sighted date → first day of new Hijri month is next Gregorian day
        const firstDay = new Date(settings.moonSighted + "T00:00:00");
        firstDay.setDate(firstDay.getDate() + 1);

        const firstDayStr =
            firstDay.getFullYear() + "-" +
            String(firstDay.getMonth() + 1).padStart(2, "0") + "-" +
            String(firstDay.getDate()).padStart(2, "0");

   */       
        const newHijriAnchor =
            "1 " + settings.hijriMonthName + " " + settings.hijriYear;

        localStorage.setItem("hijriAnchorGregorian", firstDayStr);
        localStorage.setItem("hijriAnchorString", newHijriAnchor);
        localStorage.setItem("hijriSettingsMarker", newMarker);

        renderDayData(yearData);

        console.log("Hijri anchor updated:", firstDayStr, newHijriAnchor);

    } catch (err) {
        console.error("Hijri settings check failed:", err);
    }
}

function getFirstHijriDayFromMoonDate(moonDate) {
    const parts = moonDate.trim().split(" ");
    if (parts.length !== 3) return null;
    const day = parseInt(parts[0], 10);
    const monthNames = [
        "Jan", "Feb", "Mar", "Apr", "May", "Jun",
        "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"
    ];

    const month = monthNames.indexOf(parts[1]);
    const year = parseInt(parts[2], 10);

    if (isNaN(day) || month === -1 || isNaN(year)) return null;
      
    const firstDay = new Date(year, month, day);
    firstDay.setDate(firstDay.getDate() + 1);

    return (
        firstDay.getFullYear() + "-" +
        String(firstDay.getMonth() + 1).padStart(2, "0") + "-" +
        String(firstDay.getDate()).padStart(2, "0")
    );
}

async function checkHijriSettings() {

    try {

        const response = await fetch(`${API_URL}?action=getSettings`);
        const settings = await response.json();

        if (!settings || settings.error) return;

            if (yearData) {
                yearData.nextNewMoon = settings.nextNewMoon || "";
            }

        const newMarker = JSON.stringify({
            moonSighted: settings.moonSighted,
            hijriMonth: settings.hijriMonth,
            hijriMonthName: settings.hijriMonthName,
            hijriYear: settings.hijriYear,
            nextNewMoon: settings.nextNewMoon
        });

        const oldMarker = localStorage.getItem("hijriSettingsMarker");

        // First check: establish current settings
        if (!oldMarker) {
            localStorage.setItem("hijriSettingsMarker", newMarker);
            console.log("Hijri settings marker initialized.");
            renderDayData(yearData);
            return;
        }

        // No change
        if (newMarker === oldMarker) return;

        console.log("New Hijri settings detected.");

        const firstHijriDay = getFirstHijriDayFromMoonDate(
            settings.moonSighted
        );

        if (!firstHijriDay) {
            console.error("Invalid moon-sighting date:", settings.moonSighted);
            return;
        }

        const newHijriAnchor = "1 " + settings.hijriMonthName + " " + settings.hijriYear;
        localStorage.setItem("hijriAnchorGregorian", firstHijriDay);
        localStorage.setItem(  "hijriAnchorString", newHijriAnchor );
        localStorage.setItem( "hijriSettingsMarker", newMarker );

        renderDayData(yearData);

        console.log("Hijri anchor updated:", firstHijriDay, newHijriAnchor  );

    } catch (err) {
        console.error("Hijri settings check failed:", err);
    }
}

function adjustTime(timeStr, offsetMinutes){
    if(!timeStr || timeStr==="---") return timeStr;
    // Handle intervals like 06.46-07.00
    if(timeStr.includes("-")){
        const parts = timeStr.split("-");
        return (adjustTime(parts[0], offsetMinutes) + "-" + adjustTime(parts[1], offsetMinutes));
    }
    // Accept both 05:25 and 5.25
    const clean = timeStr.replace(".", ":");
    const p = clean.split(":");
    let mins = parseInt(p[0],10)*60 + parseInt(p[1],10);
    mins += offsetMinutes;

    while(mins < 0) mins += 1440;
    while(mins >= 1440) mins -= 1440;

    const h = Math.floor(mins/60);
    const m = mins%60;

    return (String(h).padStart(2,"0") + "." + String(m).padStart(2,"0") );
}

function renderDayData(d = yearData, targetDateObj = new Date()) {
    document.getElementById("loader").style.display = "none";
    const targetDay = targetDateObj.getDate();
    const targetMonth = targetDateObj.getMonth();
    // -------------------------------------------------
    // OFFLINE HIJRI ENGINE
    // -------------------------------------------------
    const todayStr = getLocalDateString();
    let calculatedHijri = d.hijri || "--";

    const anchorGregorian = localStorage.getItem("hijriAnchorGregorian");
    const anchorHijri = localStorage.getItem("hijriAnchorString");

    if (anchorGregorian && anchorHijri) {
        const anchorDate = new Date(anchorGregorian + "T00:00:00");

        const diffDays = Math.floor(
            (targetDateObj - anchorDate) /
            (1000 * 60 * 60 * 24)
        );

        if (diffDays === 0) {
            calculatedHijri = anchorHijri;

        } else {
            const match = anchorHijri.match(
                /^(\d+)\s+(.+?)\s+(\d{4})$/
            );

            if (match) {
                const baseDay = parseInt(match[1], 10);
                const baseMonthName = match[2];
                const baseYear = parseInt(match[3], 10);
                const hijriMonths = [
                    "Muharram", "Safar", "Rabi Al-Awwal", "Rabi Al-Thani", "Jumada Al-Awwal", "Jumada Al-Akhirah", "Rajab", "Sha'ban", "Ramadan", "Shawwal",
                    "Dhul Qa'dah", "Dhul Hijjah" ];

                const baseMonthIndex = hijriMonths.indexOf(baseMonthName);

                if (
                    baseDay >= 1 &&
                    baseDay <= 30 &&
                    baseMonthIndex !== -1
                ) {

                    // FORWARD DATE SELECTION
                    // Assume 30 days per Hijri month.
                    if (diffDays > 0) {
                        const totalDays = (baseDay - 1) + diffDays;
                        const monthAdvance =  Math.floor(totalDays / 30);
                        const newDay =  (totalDays % 30) + 1;
                        const totalMonths =   baseMonthIndex + monthAdvance;
                        const newMonthIndex =  totalMonths % 12;
                        const yearAdvance =  Math.floor(totalMonths / 12);
                        const newYear =  baseYear + yearAdvance;
                        calculatedHijri =   `${newDay} ${hijriMonths[newMonthIndex]} ${newYear}`;
                    } else {
                        // BACKWARD DATE SELECTION
                        // Preserve existing safety behaviour.
                        // Do not invent previous Hijri months.
                        const newDay = baseDay + diffDays;
                        calculatedHijri =
                            (newDay > 0 && newDay <= 30)
                                ? `${newDay} ${baseMonthName} ${baseYear}`
                                : "--";
                    }
                }
            }
        }
    }

    document.getElementById("isl-hero").innerText = calculatedHijri;
/*
    const todayStr = getLocalDateString();
    let calculatedHijri = d.hijri || "--";
    const anchorGregorian = localStorage.getItem("hijriAnchorGregorian");
    const anchorHijri = localStorage.getItem("hijriAnchorString");
    if (anchorGregorian && anchorHijri) {
        const anchorDate = new Date(anchorGregorian + "T00:00:00");
        const diffDays = Math.floor(
            (targetDateObj - anchorDate) /
            (1000 * 60 * 60 * 24)
        );
        if (diffDays === 0) {
            calculatedHijri = anchorHijri;
        } else {
            const match = anchorHijri.match(/^(\d+)\s+(.+)$/);
            if (match) {
                const baseDay = parseInt(match[1], 10);
                const monthText = match[2];
                const newDay = baseDay + diffDays;
                calculatedHijri =
                    (newDay > 0 && newDay <= 30)
                        ? `${newDay} ${monthText}`
                        : "--";
            }
        }
    }
    document.getElementById("isl-hero").innerText = calculatedHijri;
*/
    document.getElementById("lastUpd").innerText =
        "Last Sync: " + new Date().toLocaleTimeString( "en-GB", {hour: "2-digit", minute: "2-digit"} );
    // -------------------------------------------------
    // FIND TODAY
    // -------------------------------------------------
    const days = d.months[targetMonth].days;
    let r = null;
    for (let i = 1; i < days.length; i++) {
        if (Number(days[i][0]) === targetDay) {
            r = days[i];
            break;
        }
    }
    if (!r) {
        document.getElementById("content").innerHTML =
            '<div style="text-align:center;padding:20px;color:var(--warning);font-weight:bold;">No data found for this date.</div>';
        return;
    }

    // -------------------------------------------------
    // PERSONAL SETTINGS
    // -------------------------------------------------
    const offset = Number(personalSettings.locationOffset) || 0;
    const subheSadiq =  adjustTime(r[1], -offset);
    const fajrStart =  adjustTime(r[2], -offset);
    const fajrAzaan =  r[3];
    const fajrJamaat =  r[4];
    const sunrise =  adjustTime(r[5], -offset);
    const zawaal =  r[6];
    const zohrStart =  r[7];
    const zohrAzaan =  "---";
    const zohrJamaat =  "13:00";
    let asrStart =  adjustTime(r[8], -offset);
    if (personalSettings.asrMethod === ASR_METHOD.SHAAFII) {
        asrStart = adjustTime(asrStart, -60);    }
    const asrAzaan = r[9];
    const asrJamaat = r[10];
    const sunset = adjustTime(r[11], offset);
    const maghribStart = adjustTime(r[12], offset);
    const maghribAzaan = maghribStart;
    const maghribJamaat = "---";
    const eshaStart = adjustTime(r[13], offset);
    const eshaAzaan = r[14];
    const eshaJamaat = r[15];

// MAGHRIB HIJRI ROLLOVER — use the selected date's Hijri date

            const now = new Date();
            const isSelectedToday =
                targetDateObj.getFullYear() === now.getFullYear() &&
                targetDateObj.getMonth() === now.getMonth() &&
                targetDateObj.getDate() === now.getDate();
            
            // Only apply the live Maghrib rollover when viewing today.
            // Historical and future date searches retain their calculated Hijri date.
            if (isSelectedToday) {
                const hijriSettings = JSON.parse(
                    localStorage.getItem("hijriSettingsMarker") || "null"
                );
            
                const hijriMonths = [
                    "Muharram", "Safar", "Rabi Al-Awwal",  "Rabi Al-Thani", "Jumada Al-Awwal", "Jumada Al-Akhirah", "Rajab", "Sha'ban", "Ramadan", "Shawwal",
                    "Dhul Qa'dah", "Dhul Hijjah"
                ];
            
                const hijriMatch = calculatedHijri.match(
                    /^(\d+)\s+(.+?)\s+(\d{4})$/
                );
            
                if (hijriMatch) {
                    const currentHijriDay = Number(hijriMatch[1]);
                    const currentHijriMonthName = hijriMatch[2];
                    const currentHijriYear = Number(hijriMatch[3]);
                    const currentHijriMonth = hijriMonths.indexOf(currentHijriMonthName) + 1;
            
                    if (currentHijriMonth > 0) {
            
                        const temporaryHijri = applyMaghribHijriRollover({
                            maghribTime: maghribStart,
                            currentHijriMonth: currentHijriMonth,
                            currentHijriYear: currentHijriYear,
                            currentHijriDay: currentHijriDay
                        });
            
                        if (temporaryHijri) {
                            updateTemporaryHijriDisplay(temporaryHijri);
                        }
                    }
                }
            
                console.log("Selected Hijri date:", calculatedHijri);
                console.log("Hijri settings:", hijriSettings);
            }

    // -------------------------------------------------
    // HTML
    // -------------------------------------------------
    const tripleRow = (name, sub, start, azaan, jamaat) => `
        <div class="prayer-row raised">
            <div class="n-stack">
                <span class="p-sub">${sub}</span>
                <span class="p-name">${name}</span>
            </div>
            <div class="t-box">
                <span class="lbl">Start</span>
                <span class="tim">${start}</span>
            </div>
            <div class="t-box">
                <span class="lbl">Azaan</span>
                <span class="tim">${azaan}</span>
            </div>
            <div class="t-box">
                <span class="lbl">Jamaat</span>
                <span class="tim">${jamaat}</span>
            </div>
        </div>`;
    const singleRow = (name, sub, time, sun = false) => `
        <div class="prayer-row ${sun ? "sunken" : "raised"} single">
            <div class="n-stack">
                <span class="p-sub">${sub}</span>
                <span class="p-name">${name}</span>
            </div>
            <div class="t-box">
                <span class="tim">${time}</span>
            </div>
        </div>`;

    let h = "";
h += singleRow(    "Subhe Sadiq",    "Tahajjud End",    subheSadiq);
h += tripleRow(    "Fajr",    "Morning Prayer",    fajrStart,    fajrAzaan,    fajrJamaat);
h += singleRow(    "Sunrise",    "Prohibited",    sunrise,    true);
h += singleRow(    "Zawaal",    "Prohibited",    zawaal,    true);
h += tripleRow(    "Zohr",    "Midday Prayer",    zohrStart,    zohrAzaan,    zohrJamaat);
h += tripleRow(    "Assr",    "Afternoon Prayer",    asrStart,    asrAzaan,    asrJamaat);
h += singleRow(    "Sunset",    "Prohibited",    sunset,    true);
h += tripleRow(    "Maghrib",    "Evening Prayer",    maghribStart,    maghribAzaan,    maghribJamaat);
h += tripleRow(    "Esha",      "Night Prayer",    eshaStart,   eshaAzaan,   eshaJamaat);
 
  h += `
   
    <div id="monthlyTimetable" class="monthly-timetable">
      <div class="timetable-header" onclick="toggleMonthlyTimetable()">
        <span>Timetables for Entire Month</span>
        <span id="timetableArrow">▼</span>
      </div>
      
      <div class="timetable-notice">
        Times @Sea-Level: Without Altitude Offsets
      </div>

      <div id="monthSelector" class="month-selector">
        <button type="button" class="month-btn active" onclick="selectTimetableMonth(0)">Jan</button>
        <button type="button" class="month-btn" onclick="selectTimetableMonth(1)">Feb</button>
        <button type="button" class="month-btn" onclick="selectTimetableMonth(2)">Mar</button>
        <button type="button" class="month-btn" onclick="selectTimetableMonth(3)">Apr</button>
        <button type="button" class="month-btn" onclick="selectTimetableMonth(4)">May</button>
        <button type="button" class="month-btn" onclick="selectTimetableMonth(5)">Jun</button>
        <button type="button" class="month-btn" onclick="selectTimetableMonth(6)">Jul</button>
        <button type="button" class="month-btn" onclick="selectTimetableMonth(7)">Aug</button>
        <button type="button" class="month-btn" onclick="selectTimetableMonth(8)">Sep</button>
        <button type="button" class="month-btn" onclick="selectTimetableMonth(9)">Oct</button>
        <button type="button" class="month-btn" onclick="selectTimetableMonth(10)">Nov</button>
        <button type="button" class="month-btn" onclick="selectTimetableMonth(11)">Dec</button>
      </div>
      
      <div class="timetable-scroll">
        <table id="timetableTable"></table>
      </div>    
    </div>
    
       <div class="prayer-row raised" style="margin-top: 30px; background: #fff; border-left: 6px solid var(--primary); grid-template-columns: 1fr 1fr;">
            <div class="n-stack">
              <span class="p-name">Moon Sighted Date</span>
            </div>
            <div class="t-box" style="text-align: right; padding-right: 15px; justify-content: center;">
              <span class="tim" style="font-size: 1rem; color: var(--primary);">${d.sightDate || 'N/A'}</span>
            </div>
         </div>
       <div class="prayer-row raised" style="margin-top: 30px; background: #fff; border-left: 6px solid var(--primary); grid-template-columns: 1fr 1fr;">
            <div class="n-stack">
              <span class="p-name">Next New Moon</span>
            </div>
            <div class="t-box" style="text-align: right; padding-right: 15px; justify-content: center;">
              <span class="tim" style="font-size: 1rem; color: var(--primary);"> ${d.nextIslamicMonth || 'N/A'} ${d.nextNewMoon || 'N/A'}</span> 
            </div>
         </div>
         
    
  `;

  if (d.events && d.events.length > 0) {
    h += `<div style="margin-top: 20px; padding: 18px; background: white; border-radius: 20px; box-shadow: 4px 4px 10px var(--shadow-dark);">`;
    h += `<div style="font-size: 0.7rem; color: var(--primary); font-weight: 900; text-transform: uppercase; border-bottom: 2px solid var(--bg); margin-bottom: 12px; padding-bottom: 5px;">IMPORTANT DATES in ${d.hijriMonth}</div>`;

    const hijriAnchor = localStorage.getItem("hijriAnchorGregorian");
    const anchorDate = hijriAnchor ? new Date(hijriAnchor + "T00:00:00") : null;

    d.events.forEach(ev => {
      let gregorianDate = "";

      const eventDay = parseInt(ev.day, 10);

      if (anchorDate && !isNaN(anchorDate.getTime()) && eventDay > 0) {
        const eventDate = new Date(anchorDate);
        eventDate.setDate(eventDate.getDate() + eventDay - 1);

        gregorianDate = eventDate.toLocaleDateString("en-GB", {
          day: "numeric",
          month: "short"
        });
      }

      const displayDay = gregorianDate
        ? `${ev.day} - ${gregorianDate}`
        : ev.day;

             
      h += `<div style="display: flex; gap: 12px; padding: 10px 0; border-bottom: 1px solid #f2f7f7; font-size: 0.8rem;">
          <span style="font-weight: 900; color: var(--primary);">${displayDay}</span>
          <span>${ev.detail}</span>
        </div>`;
    });

    h += `</div>`;
  }
  document.getElementById('content').innerHTML = h;

      
}

function openLocation(){
  //  window.location.href="location.html";
   showDialog("🚧", "Coming Soon", "This feature is currently under development.\n\nIn shaa Allah it will be available in a future update." );
}

function openTheme(){
 //   window.location.href="theme.html";
   showDialog("🚧", "Coming Soon", "This feature is currently under development.\n\nIn shaa Allah it will be available in a future update." );
}

function openMosqueInfo(){
 //   window.location.href="mosque.html";
   showDialog("🚧", "Coming Soon", "This feature is currently under development.\n\nIn shaa Allah it will be available in a future update." );
}

function openNotifications(){
 //   window.location.href="notifications.html";
  showDialog("🚧", "Coming Soon", "This feature is currently under development.\n\nIn shaa Allah it will be available in a future update." );
}

function openAbout(){
  //  window.location.href="about.html";
  showDialog("🚧", "Coming Soon", "This feature is currently under development.\n\nIn shaa Allah it will be available in a future update." );
}
      
function updatePrayerSettingsDialog(){
  if(!tempPrayerSettings) return;
  document.getElementById("offsetValue").innerText =
      tempPrayerSettings.locationOffset + " min";
  document.getElementById("asrMethodSelect").value =
      tempPrayerSettings.asrMethod;
  const summary =
      document.getElementById("settingsSummary");
  if(tempPrayerSettings.locationOffset !==0 || tempPrayerSettings.asrMethod !== ASR_METHOD.HANAFI )
  {
     summary.innerHTML = `
      <b>ℹ Preview Changes</b><br><br>
      Location Offset :
      ${tempPrayerSettings.locationOffset} min
      <br>
      Asr Method :
      ${
        tempPrayerSettings.asrMethod === ASR_METHOD.HANAFI
        ?
        "Hanafi"
        :
        "Shaafi' / Hanbali"
      }
      `;
  }
  else{
      summary.innerHTML =
      "<b>✓ Official Jummah Masjid's Timetable</b>";
  }
  }

// =====================================================
// HIJRI ARCHIVES
// =====================================================
let hijriArchiveData = null;
let showingOriginalYears = false;

async function showYearCalendar() {
    const modal = document.getElementById("hijriArchiveModal");
    modal.style.display = "flex";
    document.getElementById("archiveContent").innerHTML = `
        <div class="archiveLoader">
            Loading Hijri Archives...
        </div>
    `;
      if (!hijriArchiveData) {
      
          // First try persistent offline storage
          const cachedArchive = localStorage.getItem(ARCHIVE_CACHE_KEY);
      
          if (cachedArchive) {
              try {
                  hijriArchiveData = JSON.parse(cachedArchive);
                  buildArchiveYearSelector();
              } catch (err) {
                  console.warn("Invalid archive cache. Removing it.");
                  localStorage.removeItem(ARCHIVE_CACHE_KEY);
              }
          }
      
          // Nothing cached — fetch from backend
          if (!hijriArchiveData) {
              try {
                  const response =
                      await fetch(`${API_URL}?action=getYears`);
      
                  const result = await response.json();
      
                  if (!result.success) {
                      throw new Error(
                          result.error || "Unable to load archive."
                      );
                  }
      
                  hijriArchiveData = result.data;
      
                  // Save archive permanently for offline use
                  localStorage.setItem(
                      ARCHIVE_CACHE_KEY,
                      JSON.stringify(hijriArchiveData)
                  );
      
                  buildArchiveYearSelector();
      
              } catch (err) {
                  console.error("Hijri archive error:", err);
      
                  document.getElementById("archiveContent").innerHTML = `
                      <div class="archiveLoader">
                          Unable to load Hijri Archives.
                          <br><br>
                          Please check your connection.
                      </div>
                  `;
                  return;
              }
          }
      } else {
                buildArchiveYearSelector();
            }
      
      showingOriginalYears = false;
}
            

async function refreshArchiveSilently() {
    try {
        const response = await fetch(`${API_URL}?action=getYears`);
        const result = await response.json();

        if (!result.success) {
            return;
        }

        const latestArchive = result.data;
        const cachedArchive = localStorage.getItem(ARCHIVE_CACHE_KEY);

        // No cached archive yet
        if (!cachedArchive) {
            localStorage.setItem(
                ARCHIVE_CACHE_KEY,
                JSON.stringify(latestArchive)
            );

            console.log("Hijri Archive cache created silently.");
            return;
        }

        // Compare cached archive with backend archive
        const cachedData = JSON.parse(cachedArchive);

        if (JSON.stringify(cachedData) === JSON.stringify(latestArchive)) {
            console.log("Hijri Archive is already up to date.");
            return;
        }

        // New archive data detected
        localStorage.setItem(
            ARCHIVE_CACHE_KEY,
            JSON.stringify(latestArchive)
        );

        // Keep the in-memory copy synchronized too
        hijriArchiveData = latestArchive;

        console.log("Hijri Archive silently updated.");
    } catch (err) {
        // Network unavailable → leave existing offline cache untouched
        console.log("Hijri Archive background refresh skipped.");
    }
}
function buildArchiveYearSelector() {
    const select = document.getElementById("archiveYearSelect");
    select.innerHTML = "";
    /*
       Row 0 = title
       Row 1 = headings
       Row 2+ = years
    */
    for (let i = 2; i < hijriArchiveData.length; i++) {
        const row = hijriArchiveData[i];
        if (!row[0]) continue;

        const option = document.createElement("option");
        option.value = i;
        option.textContent = row[0];
        select.appendChild(option);
    }

    if (select.options.length > 0) {
        /*
           Default to the latest available Hijri year
        */

        select.selectedIndex =
            select.options.length - 1;
        displayArchiveYear(
            select.value
        );
    }
}

function displayArchiveYear(rowIndex) {
    if (!hijriArchiveData) return;
    const row = hijriArchiveData[Number(rowIndex)];
    if (!row) return;
    let html = "";

    /*
       Columns:
       0 = Year
       1 = Muharram date
       2 = Muharram days
       3 = Safar date
       4 = Safar days
       ...
    */

    for (let col = 1; col < row.length; col += 2) {
        const monthHeading = hijriArchiveData[1][col];
        const monthDate = row[col];
        if (!monthHeading || !monthDate) continue;
        html += `
            <div class="archiveMonthRow">
                <span class="archiveMonthName">
                    ${monthHeading}
                </span>
                <span class="archiveMonthDate">
                    ${monthDate}
                </span>
            </div>
        `;
    }

    document.getElementById("archiveContent").innerHTML =
        html || `
            <div class="archiveLoader">
                No archive data available.
            </div>
        `;
}


function toggleOriginalYearsView() {
    if (!hijriArchiveData) return;
    const content =
        document.getElementById("archiveContent");
    if (!showingOriginalYears) {
        let html = `
            <div class="archiveOriginal">
                <table>
                    <tbody>
        `;
        hijriArchiveData.forEach((row, rowIndex) => {
            html += "<tr>";
            row.forEach((cell) => {
                if (rowIndex < 2) {
                    html += `<th>${cell || ""}</th>`;
                } else {
                    html += `<td>${cell || ""}</td>`;
                }
            });
            html += "</tr>";
        });
        html += `
                    </tbody>
                </table>
            </div>
        `;
        content.innerHTML = html;
        showingOriginalYears = true;
    } else {
        const select = document.getElementById("archiveYearSelect");
        displayArchiveYear(select.value);
        showingOriginalYears = false;
    }
}

function closeHijriArchives() {
    document.getElementById(
        "hijriArchiveModal"
    ).style.display = "none";
}

function toggleMonthlyTimetable() {
  const timetable = document.getElementById('monthlyTimetable');
  if (!timetable) return;
  timetable.classList.toggle('open');
}

function selectTimetableMonth(monthIndex) {
  const buttons = document.querySelectorAll('#monthSelector .month-btn');
  buttons.forEach((button, index) => {
    button.classList.toggle('active', index === monthIndex);  });
  renderMonthlyTimetable(monthIndex);
}

```javascript ```
function renderMonthlyTimetable(monthIndex) {
  if (!yearData || !Array.isArray(yearData.months)) return;
  const monthData = yearData.months.find( month => month.monthIndex === monthIndex  );

  const table = document.getElementById('timetableTable');
  if (!table) return;

  if (!monthData || !Array.isArray(monthData.days)) {
    table.innerHTML =
      '<tbody><tr><td>Monthly data unavailable.</td></tr></tbody>';
    return;
  }

  table.innerHTML = '';

  const thead = document.createElement('thead');
  const tbody = document.createElement('tbody');

  monthData.days.forEach((row, rowIndex) => {
    const tr = document.createElement('tr');

    row.slice(0, 16).forEach(value => {
      const cell = document.createElement(
        rowIndex === 0 ? 'th' : 'td'
      );

      cell.textContent = value ?? '';
      tr.appendChild(cell);
    });

    if (rowIndex === 0) {
      thead.appendChild(tr);
    } else {
      tbody.appendChild(tr);
    }
  });

  table.appendChild(thead);
  table.appendChild(tbody);
}


function applyMaghribHijriRollover({
    maghribTime,
    currentHijriMonth,
    currentHijriYear,
    currentHijriDay
}) {
    // No Moon Sighted Date check for temporary testing.

    if (!maghribTime || maghribTime === "---") return null;

    // Parse adjusted Maghrib time (HH.MM)
    const timeParts = maghribTime.replace(":", ".").split(".");
    if (timeParts.length !== 2) return null;

    const hours = Number(timeParts[0]);
    const minutes = Number(timeParts[1]);

    if (
        !Number.isInteger(hours) ||
        !Number.isInteger(minutes) ||
        hours < 0 || hours > 23 ||
        minutes < 0 || minutes > 59
    ) return null;

    const today = new Date();

    const nowMinutes = today.getHours() * 60 + today.getMinutes();
    const maghribMinutes = hours * 60 + minutes;

    // Before Maghrib: retain existing display.
    if (nowMinutes < maghribMinutes) return null;

    // Daily Hijri rollover.
    let nextDay = Number(currentHijriDay) + 1;
    let nextMonth = Number(currentHijriMonth);
    let nextYear = Number(currentHijriYear);

    // Assume 30 days per month for this test.
    if (nextDay > 30) {
        nextDay = 1;
        nextMonth++;

        if (nextMonth > 12) {
            nextMonth = 1;
            nextYear++;
        }
    }

    return {
        day: nextDay,
        month: nextMonth,
        year: nextYear
    };
}

/*
function applyMaghribHijriRollover({
    moonSightedDate,
    maghribTime,
    currentHijriMonth,
    currentHijriYear,
    currentHijriDay
}) {
    // Parse Moon Sighted Date: DD Mon YYYY
    const match = moonSightedDate?.match(
        /^(\d{1,2})\s+([A-Za-z]{3})\s+(\d{4})$/
    );

    if (!match || !maghribTime || maghribTime === "---") return null;

    const months = [
        "Jan", "Feb", "Mar", "Apr", "May", "Jun",
        "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"
    ];

    const monthIndex = months.indexOf(match[2]);
    if (monthIndex === -1) return null;

    const sightingDate = new Date(
        Number(match[3]),
        monthIndex,
        Number(match[1])
    );

    // This is the actual Gregorian moon-sighting evening.
    const today = new Date();

    const sameDay =
        today.getFullYear() === sightingDate.getFullYear() &&
        today.getMonth() === sightingDate.getMonth() &&
        today.getDate() === sightingDate.getDate();

    if (!sameDay) return null;

    // Parse adjusted Maghrib time (HH.MM)
    const timeParts = maghribTime.replace(":", ".").split(".");
    if (timeParts.length !== 2) return null;

    const hours = Number(timeParts[0]);
    const minutes = Number(timeParts[1]);

    if (
        !Number.isInteger(hours) ||
        !Number.isInteger(minutes) ||
        hours < 0 || hours > 23 ||
        minutes < 0 || minutes > 59
    ) return null;

    const nowMinutes = today.getHours() * 60 + today.getMinutes();
    const maghribMinutes = hours * 60 + minutes;

    // Before Maghrib: retain existing display.
    if (nowMinutes < maghribMinutes) return null;

    // After Maghrib: temporarily display the next Hijri month.
    let nextMonth = Number(currentHijriMonth) + 1;
    let nextYear = Number(currentHijriYear);

    if (nextMonth > 12) {
        nextMonth = 1;
        nextYear++;
    }

    return {
        day: 1,
        month: nextMonth,
        year: nextYear
    };
}

*/
function updateTemporaryHijriDisplay(rollover) {
    if (!rollover) return false;

    const hijriDisplay = document.getElementById("isl-hero");

    if (!hijriDisplay) return false;

    const hijriMonths = [
        "Muharram",
        "Safar",
        "Rabi Al-Awwal",
        "Rabi Al-Thani",
        "Jumada Al-Awwal",
        "Jumada Al-Akhirah",
        "Rajab",
        "Sha'ban",
        "Ramadan",
        "Shawwal",
        "Dhul Qa'dah",
        "Dhul Hijjah"
    ];

    const monthName = hijriMonths[rollover.month - 1];

    hijriDisplay.textContent =
        `${rollover.day} ${monthName} ${rollover.year}`;

    return true;
}

/*
function updateTemporaryHijriDisplay(rollover) {
    if (!rollover) return false;

    const hijriDisplay = document.getElementById("isl-hero");

    if (!hijriDisplay) return false;

    const hijriMonths = [
        "Muharram",
        "Safar",
        "Rabi Al-Awwal",
        "Rabi Al-Thani",
        "Jumada Al-Awwal",
        "Jumada Al-Akhirah",
        "Rajab",
        "Sha'ban",
        "Ramadan",
        "Shawwal",
        "Dhul Qa'dah",
        "Dhul Hijjah"
    ];

    const monthName = hijriMonths[rollover.month - 1];

    hijriDisplay.textContent =
        `1 ${monthName} ${rollover.year}`;

    return true;
}
*/
