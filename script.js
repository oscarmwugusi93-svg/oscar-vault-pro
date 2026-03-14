/* === DATABASE SETUP === */
let db;
const PASSWORD = "oscar123";
let uploadType = "photo";
let currentFolder = "root";

const request = indexedDB.open("VaultPro", 2);
request.onupgradeneeded = e => {
    db = e.target.result;
    if(!db.objectStoreNames.contains("diary")) db.createObjectStore("diary", { keyPath: "id", autoIncrement:true });
    if(!db.objectStoreNames.contains("calendar")) db.createObjectStore("calendar", { keyPath:"date" });
    if(!db.objectStoreNames.contains("memories")) db.createObjectStore("memories", { keyPath:"id", autoIncrement:true });
    if(!db.objectStoreNames.contains("music")) db.createObjectStore("music", { keyPath:"id", autoIncrement:true });
    if(!db.objectStoreNames.contains("folders")) db.createObjectStore("folders", { keyPath:"name" });
};
request.onsuccess = e => {
    db = e.target.result;
    loadQuote(); loadDiary(); loadCalendar(); loadMemories(); loadMusic(); loadFolders();
};

/* === LOGIN === */
function login(){
    const pass = document.getElementById("password").value;
    if(pass === PASSWORD){
        document.getElementById("authScreen").style.display="none";
        document.getElementById("app").style.display="flex";
        notify("Welcome back, Oscar!");
    } else {
        alert("Wrong Password");
    }
}

/* === NOTIFICATIONS === */
function notify(msg){
    const container = document.getElementById("notifications");
    const div = document.createElement("div");
    div.className="notification"; div.innerText=msg;
    container.appendChild(div);
    setTimeout(()=>{container.removeChild(div);},4000);
}

/* === QUOTES === */
function loadQuote(){
    const quotes=[
        "Stay focused. Your future self is watching.",
        "Discipline beats motivation.",
        "Dream big. Work quietly.",
        "Consistency builds greatness.",
        "Build a life you love."
    ];
    const day=new Date().getDate();
    document.getElementById("quote").innerText = quotes[day%quotes.length];
}

/* === SECTION NAVIGATION === */
function showSection(id){
    document.querySelectorAll(".section").forEach(sec => sec.classList.remove("active"));
    document.getElementById(id).classList.add("active");
}

/* === DIARY === */
function saveDiary(){
    const text = document.getElementById("diaryText").value;
    if(!text) return;
    const tx = db.transaction("diary","readwrite").objectStore("diary").add({text, date:new Date().toLocaleString()});
    tx.onsuccess = () => { loadDiary(); notify("Diary entry saved!"); document.getElementById("diaryText").value=""; }
}
function loadDiary(){
    const tx = db.transaction("diary","readonly").objectStore("diary").getAll();
    tx.onsuccess = e => {
        const list = document.getElementById("diaryList");
        list.innerHTML="";
        e.target.result.forEach(entry=>{
            const div = document.createElement("div"); div.className="item";
            div.innerHTML=`<strong>${entry.date}</strong><p>${entry.text}</p>`;
            list.appendChild(div);
        });
    }
}

/* === CALENDAR === */
function saveCalendar(){
    const date = document.getElementById("calendarDate").value;
    const text = document.getElementById("calendarText").value;
    if(!date || !text) return;
    const tx = db.transaction("calendar","readwrite").objectStore("calendar").put({date,text});
    tx.onsuccess = () => { loadCalendar(); notify("Calendar note saved!"); document.getElementById("calendarText").value=""; }
}
function loadCalendar(){
    const tx = db.transaction("calendar","readonly").objectStore("calendar").getAll();
    tx.onsuccess = e => {
        const container = document.getElementById("calendarEntries");
        container.innerHTML="";
        e.target.result.forEach(entry=>{
            const div = document.createElement("div"); div.className="item";
            div.innerHTML=`<strong>${entry.date}</strong><p>${entry.text}</p>`;
            container.appendChild(div);
        });
    }
}

/* === FILE UPLOADS === */
function triggerUpload(type){
    uploadType=type;
    document.getElementById("fileInput").click();
}
const fileInput = document.getElementById("fileInput");
fileInput.addEventListener("change", e => {
    Array.from(e.target.files).forEach(file=>{
        uploadFile(file, uploadType, currentFolder);
    });
});
function uploadFile(file, type, folder){
    const reader = new FileReader();
    reader.onload = function(){
        const tx = db.transaction("memories","readwrite").objectStore("memories");
        tx.add({name:file.name,type,folder,data:reader.result,date:new Date().toLocaleString()}).onsuccess=()=>{ loadMemories(); notify(file.name+" uploaded!"); }
    }
    reader.readAsDataURL(file);
}

/* === DRAG & DROP === */
const uploadArea=document.getElementById("uploadArea");
uploadArea.addEventListener("dragover", e=>{ e.preventDefault(); uploadArea.classList.add("dragover"); });
uploadArea.addEventListener("dragleave", e=>{ e.preventDefault(); uploadArea.classList.remove("dragover"); });
uploadArea.addEventListener("drop", e=>{
    e.preventDefault(); uploadArea.classList.remove("dragover");
    Array.from(e.dataTransfer.files).forEach(file=>uploadFile(file,"doc", currentFolder));
});

/* === MEMORIES === */
function loadMemories(){
    const tx = db.transaction("memories","readonly").objectStore("memories").getAll();
    tx.onsuccess = e=>{
        const list = document.getElementById("memoryList");
        const timeline = document.getElementById("timelineContainer");
        list.innerHTML=""; timeline.innerHTML="";
        e.target.result
        .filter(file => file.folder === currentFolder)
        .sort((a,b)=>a.name.localeCompare(b.name))
        .forEach(file=>{
            const div=document.createElement("div"); div.className="item";
            if(file.type=="photo") div.innerHTML=`<p>${file.name}</p><img src="${file.data}" class="memoryImg">`;
            else if(file.type=="music") div.innerHTML=`<p>${file.name}</p><audio controls src="${file.data}"></audio>`;
            else if(file.type=="doc") div.innerHTML=`<p>${file.name}</p><a href="${file.data}" download="${file.name}" style="color:#f59e0b">${file.name}</a>`;
            list.appendChild(div);

            const t=document.createElement("div"); t.className="timelineItem"; t.innerHTML=`<strong>${file.date}</strong><p>${file.name}</p>`;
            timeline.appendChild(t);
        });
    }
}

/* === MUSIC === */
document.getElementById("musicUpload").addEventListener("change", e=>{
    Array.from(e.target.files).forEach(file=>{
        const reader = new FileReader();
        reader.onload = function(){
            db.transaction("music","readwrite").objectStore("music").add({name:file.name,data:reader.result}).onsuccess=loadMusic;
        }
        reader.readAsDataURL(file);
    });
});
function loadMusic(){
    const tx = db.transaction("music","readonly").objectStore("music").getAll();
    tx.onsuccess = e=>{
        const list = document.getElementById("musicList"); list.innerHTML="";
        e.target.result.forEach(track=>{
            const div=document.createElement("div"); div.className="item";
            div.innerHTML=`<strong>${track.name}</strong><audio controls src="${track.data}"></audio>`;
            list.appendChild(div);
        });
    }
}

/* === FOLDERS & NESTED TREE === */
function createNewFolder(){
    let name = prompt("Folder name"); if(!name) return;
    const tx = db.transaction("folders","readwrite").objectStore("folders");
    tx.add({name}).onsuccess=()=>{
        loadFolders(); notify("Folder '"+name+"' created!");
    }
}
function loadFolders(){
    const tx = db.transaction("folders","readonly").objectStore("folders").getAll();
    tx.onsuccess = e=>{
        const tree = document.getElementById("folderTree"); tree.innerHTML="";
        e.target.result.forEach(folder=>{
            const li = document.createElement("li");
            li.innerText=folder.name;
            li.onclick=()=>{ currentFolder = folder.name; loadMemories(); notify("Switched to folder '"+folder.name+"'"); };
            tree.appendChild(li);
        });
    }
}