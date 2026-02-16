const BACKEND = "http://localhost:3001/logs";
const SUBMIT = "http://localhost:3001/submit";
const ATTEMPT_ID = crypto.randomUUID();
const MAX_EXIT = 2;

let exitCount = 0;
let time = 300;
let logs = JSON.parse(localStorage.getItem("examLogs")) || [];

const webcam = document.getElementById("webcam");
const timer = document.getElementById("timer");

// 🆕 Questions
const questions = [
  {id:1, q:"Capital of India?"},
  {id:2, q:"2 + 2 = ?"}
];
let current = 0;

function alertBox(msg){
  const d=document.createElement("div");
  d.className="alert";
  d.innerText=msg;
  document.body.appendChild(d);
  setTimeout(()=>d.remove(),3000);
}

// ---------------- LOGGING ----------------
function log(eventType, meta={}){
  const e = {
    event: eventType,
    timestamp: new Date().toISOString(),
    attemptId: ATTEMPT_ID,
    browser: navigator.userAgent,
    fullscreen: !!document.fullscreenElement,
    focus: !document.hidden,
    meta
  };
  logs.push(e);
  localStorage.setItem("examLogs",JSON.stringify(logs));
}

setInterval(()=>{
  if(logs.length>0){
    fetch(BACKEND,{
      method:"POST",
      headers:{"Content-Type":"application/json"},
      body:JSON.stringify(logs)
    }).then(()=>localStorage.removeItem("examLogs"));
    logs=[];
  }
},5000);

// ---------------- START ----------------
document.getElementById("startBtn").onclick = async ()=>{
  try{
    const stream = await navigator.mediaDevices.getUserMedia({video:true});
    webcam.srcObject = stream;
    log("CAMERA_GRANTED");
  }catch{
    alert("Camera required!");
    log("CAMERA_DENIED");
    return;
  }

  log("FULLSCREEN_REQUESTED");
  await document.documentElement.requestFullscreen();
  log("FULLSCREEN_ENTERED");

  document.getElementById("overlay").style.display="none";
  log("EXAM_STARTED");

  showQuestion();
  startTimer();
  startFaceDetection();
};

// ---------------- QUESTIONS ----------------
function showQuestion(){
  document.getElementById("qText").innerText = questions[current].q;
  log("QUESTION_SHOWN",{questionId:questions[current].id});
}

function answer(ans){
  log("ANSWERED",{questionId:questions[current].id, answer:ans});
  current++;
  if(current<questions.length) showQuestion();
  else endExam();
}

// ---------------- TIMER ----------------
function startTimer(){
  setInterval(()=>{
    time--;
    timer.innerText=time;
    log("TIMER",{time});
    if(time<=0) endExam();
  },1000);
}

// ---------------- FACE ----------------
async function startFaceDetection(){
  await faceapi.nets.tinyFaceDetector.loadFromUri(
    "https://cdn.jsdelivr.net/npm/face-api.js@0.22.2/models"
  );

  setInterval(async ()=>{
    const faces = await faceapi.detectAllFaces(
      webcam,new faceapi.TinyFaceDetectorOptions()
    );
    if(faces.length===0){
      alertBox("Face Missing"); log("FACE_MISSING");
    }
    else if(faces.length>1){
      alertBox("Multiple Faces"); log("MULTIPLE_FACES");
    }
    else log("FACE_OK");
  },3000);
}

// ---------------- FULLSCREEN ----------------
document.addEventListener("fullscreenchange",()=>{
  if(!document.fullscreenElement){
    exitCount++;
    log("FULLSCREEN_EXIT");
    document.getElementById("fsModal").style.display="flex";

    if(exitCount>MAX_EXIT){
      log("TEST_TERMINATED");
      endExam();
    }
  } else {
    document.getElementById("fsModal").style.display="none";
    log("FULLSCREEN_REENTERED");
  }
});

function reEnter(){
  document.documentElement.requestFullscreen();
}

// ---------------- TAB ----------------
document.addEventListener("visibilitychange",()=>{
  if(document.hidden){
    alertBox("Tab Switch Detected");
    log("TAB_SWITCH");
  }
});

// ---------------- COPY PASTE ----------------
document.addEventListener("copy",e=>{
  e.preventDefault(); log("COPY"); alertBox("Copy Blocked");
});
document.addEventListener("paste",e=>{
  e.preventDefault(); log("PASTE"); alertBox("Paste Blocked");
});

// ---------------- SUBMIT ----------------
function endExam(){
  fetch(SUBMIT,{method:"POST"});
  document.body.innerHTML="<h1 style='color:red;text-align:center'>Test Submitted</h1>";
}
