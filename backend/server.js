const express = require("express");
const cors = require("cors");

const app = express();
app.use(cors());
app.use(express.json());

let logs=[];
let locked=false;

app.post("/logs",(req,res)=>{
  if(locked) return res.status(403).send("Logs locked");
  logs.push(...req.body);
  res.json({ok:true});
});

app.post("/submit",(req,res)=>{
  locked=true;
  res.json({ok:true});
});

app.get("/logs",(req,res)=>{
  res.json(logs);
});

/* 🆕 Employer Audit API */
app.get("/attempts",(req,res)=>{
  const grouped = {};
  logs.forEach(l=>{
    if(!grouped[l.attemptId]) grouped[l.attemptId]=[];
    grouped[l.attemptId].push(l);
  });
  res.json(grouped);
});

app.listen(3001,()=>console.log("Server running on 3001"));
