/* Keighran HQ: sample data. Every client, matter and figure is made up for the demo.
   Seeded once into the browser, then the firm can change anything. */
(function(){
const DAY=864e5;
function at(daysAgo,h){const d=new Date();d.setHours(h==null?9:h,0,0,0);return new Date(d.getTime()-daysAgo*DAY).toISOString()}
function ahead(days){const d=new Date();d.setHours(9,0,0,0);return new Date(d.getTime()+days*DAY).toISOString().slice(0,10)}

const STAGES=["New enquiry","Replied","Capability statement sent","Costs agreement sent","Accepted","AML/CTF checks","Matter opened","Trust funds received"];

const USERS=[
 {id:"duane",name:"Duane Keighran",short:"Duane",role:"Managing Director",access:"Owner",email:"duane@keighranlegal.com",color:"#C24C27"},
 {id:"cindy",name:"Cindy Fuller",short:"Cindy",role:"Operations Manager",access:"Admin",email:"cindy@keighranlegal.com",color:"#22466F"},
 {id:"caitlin",name:"Caitlin",short:"Caitlin",role:"Client relationships",access:"Team",email:"caitlin@keighranlegal.com",color:"#1F7A4D"}
];

function e(id,name,contact,area,matter,value,src,ref,via,days,stage,stageDays,owner,extra){
  return Object.assign({id,name,contact,email:contact.toLowerCase().replace(/[^a-z]+/g,".").replace(/^\.|\.$/g,"")+"@example.com.au",area,matter,value,src,ref,via,received:at(days,9+(id%7)),stage,stageAt:at(stageDays,10),owner,fu:[],lost:null,notes:"",history:[{at:at(days,9+(id%7)),by:"duane",what:"Enquiry received ("+via+")"}]},extra||{});
}
const ENQ=[
 e(1,"Harbourline Developments","Mia Tran","Real Estate","Off the plan contracts, 42 lots, Parramatta",85000,"Referral","Tran Partners (existing client)","Email to Duane",0,0,0,"caitlin"),
 e(2,"Coastview Hotel Group","James Holt","Hotels","Hotel management agreement review",42000,"Hotel agent","CBRE Hotels","Phone call to Duane",3,2,2,"cindy"),
 e(3,"Northgate Builders","Priya Nair","Construction","Head contract review, two sites",28000,"Past client","","info@",7,3,5,"caitlin"),
 e(4,"Riverbend Community Housing","Tom Walker","Real Estate","Lease portfolio refresh, 60 dwellings",36000,"Referral","Riverbend board member","Email to Duane",1,1,1,"caitlin"),
 e(5,"Saltwater Resorts","Ella Brooks","Hotels","Hotel sale, contract and HMA novation",120000,"Hotel agent","JLL Hotels","Email to Duane",12,5,2,"cindy"),
 e(6,"Ironbark Property Trust","Sam Patel","Real Estate","Retail lease, three shops",9500,"Website form","","Website",15,7,1,"caitlin"),
 e(7,"Elm Street Holdings","Grace Lee","Real Estate","Option deed, development site",18000,"Referral","HTL Property","Phone call to Duane",24,-1,10,"caitlin",{lost:"Went with their existing lawyers"}),
 e(8,"Department of Regional Housing (sample)","Policy and Projects team","Government","Letter of instruction: land transfer, standard forms",22000,"Government panel","","Email to Duane",4,2,6,"cindy"),
 e(9,"Bluegum Hospitality","Noah Kim","Hotels","Lease of hotel ground floor retail",14000,"Past client","","Phone call to Duane",9,4,1,"cindy"),
 e(10,"Sandstone Living","Ava Morgan","Real Estate","Acquisition of a mixed use site",55000,"Referral","CBRE Capital Markets","Email to Duane",5,3,3,"caitlin"),
 e(11,"Westside Civil","Liam Chen","Construction","Payment claim dispute, SOPA",12000,"Duane's network","","Phone call to Duane",30,-1,20,"caitlin",{lost:"Fee too high for the claim size"}),
 e(12,"Pacific Crown Hotels","Olivia Reid","Hotels","Three hotel management agreements, Queensland",95000,"Hotel agent","HTL Property","Email to Duane",20,6,4,"cindy")
];
ENQ[2].fu=["ca1"];ENQ[9].fu=[];ENQ[7].fu=["cs1"];

const TEAM=[
 {id:"t1",name:"Duane Keighran",role:"Managing Director",area:"Real Estate, Hotels",start:"2021",pc:ahead(208)},
 {id:"t2",name:"Cindy Fuller",role:"Operations Manager",area:"Operations, HR, Finance",start:"2021",pc:""},
 {id:"t3",name:"Caitlin",role:"Client relationships",area:"Enquiries and tracker",start:"2023",pc:""},
 {id:"t4",name:"Senior Associate (sample)",role:"Senior Associate",area:"Hotels",start:"2022",pc:ahead(208)},
 {id:"t5",name:"Associate (sample)",role:"Associate",area:"Real Estate",start:"2023",pc:ahead(208)},
 {id:"t6",name:"Graduate Lawyer (sample)",role:"Graduate Lawyer",area:"Construction",start:"Starts Feb 2027",pc:"",onb:true}
];
const ONB=[
 {id:"o1",t:"Contract signed and returned",who:"Cindy",done:true},
 {id:"o2",t:"Practising certificate on file",who:"Cindy",done:true},
 {id:"o3",t:"Microsoft 365 account and email set up",who:"IT",done:true},
 {id:"o4",t:"LEAP, Atto and HQ logins",who:"Cindy",done:false},
 {id:"o5",t:"Precedents library walkthrough",who:"Senior Associate",done:false},
 {id:"o6",t:"Trust account and AML/CTF training",who:"Cindy",done:false},
 {id:"o7",t:"Mentor check in, week 4",who:"Duane",done:false},
 {id:"o8",t:"Pathways program welcome",who:"Duane",done:false}
];
const RENEWALS=[
 {id:"r1",t:"Professional indemnity insurance",cat:"Insurance",due:ahead(38),owner:"Cindy",notes:"Broker quote requested"},
 {id:"r2",t:"Cyber insurance",cat:"Insurance",due:ahead(64),owner:"Cindy",notes:""},
 {id:"r3",t:"Office lease option, Level 25",cat:"Premises",due:ahead(150),owner:"Duane",notes:"Notice window opens 6 months before"},
 {id:"r4",t:"Practising certificates (all lawyers)",cat:"Compliance",due:ahead(208),owner:"Cindy",notes:"Renew before 30 June"},
 {id:"r5",t:"Trust account external examination",cat:"Compliance",due:ahead(120),owner:"Cindy",notes:""},
 {id:"r6",t:"Microsoft 365 subscription",cat:"Software",due:ahead(21),owner:"Cindy",notes:"Annual"},
 {id:"r7",t:"GoHighLevel subscription",cat:"Software",due:ahead(30),owner:"Cindy",notes:"Monthly"},
 {id:"r8",t:"Workers compensation policy",cat:"Insurance",due:ahead(12),owner:"Cindy",notes:""}
];

const TEMPLATES=[
 {id:"cs_cover",name:"Capability statement cover email",stage:"Capability statement sent",approved:true,subject:"Keighran Legal + Advisory: our capability for {matter}",
  body:"Dear {contact},\n\nThank you for thinking of us for {matter}. Attached is our capability statement, tailored to your project.\n\nWe would be glad to talk it through at a time that suits you.\n\nKind regards,\nDuane Keighran\nManaging Director"},
 {id:"cs1",name:"Follow up 1 (day 2)",stage:"Capability statement sent",approved:true,subject:"Following up: {matter}",
  body:"Dear {contact},\n\nI wanted to check the capability statement reached you and see if you had any questions about {matter}.\n\nKind regards,\nKeighran Legal + Advisory"},
 {id:"cs2",name:"Follow up 2 (day 5)",stage:"Capability statement sent",approved:false,subject:"{matter}: next steps",
  body:"Dear {contact},\n\nIf it would help, we can put together a costs agreement for {matter} so you can see the scope and fees in one place.\n\nKind regards,\nKeighran Legal + Advisory"},
 {id:"ca_cover",name:"Costs agreement cover email",stage:"Costs agreement sent",approved:true,subject:"Costs agreement: {matter}",
  body:"Dear {contact},\n\nPlease find our costs agreement for {matter} at the link below. You can read it in your browser and sign online.\n\n{link}\n\nKind regards,\nDuane Keighran"},
 {id:"ca1",name:"Costs agreement reminder (day 2)",stage:"Costs agreement sent",approved:true,subject:"Reminder: costs agreement for {matter}",
  body:"Dear {contact},\n\nA quick reminder that the costs agreement for {matter} is ready for your review at {link}.\n\nKind regards,\nKeighran Legal + Advisory"},
 {id:"ref_thanks",name:"Referral thank you",stage:"New enquiry",approved:false,subject:"Thank you for the introduction",
  body:"Dear {referrer},\n\nThank you for introducing {name} to us. We appreciate your trust and will look after them well.\n\nKind regards,\nDuane Keighran"},
 {id:"engage",name:"Engagement email",stage:"Accepted",approved:false,subject:"Welcome to Keighran Legal + Advisory",
  body:"Dear {contact},\n\nThank you for engaging us on {matter}. Here are the next steps:\n\n1. Identity verification (AML/CTF checks)\n2. Trust deposit, details attached\n3. The documents we need for this matter:\n{documents}\n\nKind regards,\nKeighran Legal + Advisory"},
 {id:"feedback",name:"Feedback email (did not proceed)",stage:"Lost",approved:false,subject:"Thank you for considering us",
  body:"Dear {contact},\n\nThank you for considering Keighran Legal + Advisory for {matter}. If you have a moment, we would value one line on why it did not go ahead, so we can keep improving.\n\nKind regards,\nKeighran Legal + Advisory"}
];
const DOCS={"Real Estate":["Signed heads of agreement or offer","Title search and plan","Current lease (if any)","Company extract and ABN"],
 "Hotels":["Existing hotel management agreement","Operator and owner company details","Financials summary (last 2 years)","Asset register"],
 "Construction":["Head contract and schedules","Payment claims and schedules","Correspondence log","Program and variations"],
 "Government":["Letter of instruction","Department standard forms","Delegations and approvals","Property and title details"]};

const SERVICES={"Real Estate":["Acquisitions and disposals","Leasing (retail, commercial, industrial)","Off the plan sales","Development and planning","Property finance"],
 "Hotels":["Hotel management agreements","Hotel acquisitions and sales","Franchise and licence agreements","Hotel leases","Operator transitions"],
 "Construction":["Head contracts and subcontracts","Security of payment","Construction disputes","Consultant appointments"],
 "Government":["Land transfers and dealings","Standard form review","Procurement and panel work","Aboriginal community and land matters"]};

const COSTITEMS=[
 {d:"Review and advise on draft contract",type:"Fixed",amt:6500},
 {d:"Negotiate amendments with the other side",type:"Hourly",rate:650,hrs:8},
 {d:"Settlement and completion",type:"Fixed",amt:3500},
 {d:"Searches and registration fees",type:"Disbursement",amt:1200}
];

const INBOX=[
 {from:"James Holt, Coastview Hotel Group",subj:"HMA: owner approval rights",sum:"Asks whether the owner can approve the annual budget. Wants a call this week.",tag:"Needs reply",draft:true},
 {from:"JLL Hotels",subj:"Saltwater sale: timetable",sum:"Exchange pushed to 19 Dec. Asks for marked up contract by Monday.",tag:"Deadline",draft:true},
 {from:"Department of Regional Housing",subj:"Instruction: land transfer",sum:"New letter of instruction with the standard forms attached. Same steps as the last matter.",tag:"New work",draft:false},
 {from:"Tran Partners",subj:"Introduction: Harbourline",sum:"Introduces Harbourline Developments for 42 off the plan contracts.",tag:"Referral",draft:true},
 {from:"Board secretary",subj:"Board papers for Thursday",sum:"Papers attached. No action until Wednesday.",tag:"FYI",draft:false}
];
const CAL=[
 {t:"08:30",what:"Coastview Hotel Group call",note:"Owner approval rights"},
 {t:"11:00",what:"Team catch up",note:"Pipeline and January leave"},
 {t:"14:00",what:"Saltwater Resorts: contract mark up",note:"Hold time, tentative"},
 {t:"16:00",what:"Board meeting",note:"Until 7pm"}
];

window.HQ_SEED={STAGES,USERS,ENQ,TEAM,ONB,RENEWALS,TEMPLATES,DOCS,SERVICES,COSTITEMS,INBOX,CAL,version:2};
})();
