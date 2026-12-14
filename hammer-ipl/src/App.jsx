import React, { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { initializeApp, getApps } from "firebase/app";
import { set as fbSet, get as fbGet, onValue, remove as fbRemove, ref as fbRef, update as fbUpdate, increment as fbIncrement, getDatabase } from "firebase/database";
import { fbReady, firebaseConfig, roomRef, actionsRef, actionRef } from "./firebase.js";

// [name, country, IPL span, role, batSkill, batPower, batConsistency, bowlSkill, bowlVariation, bowlControl, keeping, tier, iconic franchise]
// role: B batter, F fast, S spin, W keeper, A all-rounder. tier 1 marquee → 4.
// Ratings are IPL-only and peer-relative: judged against the IPL seasons each player actually played in,
// so Sehwag's 2008-era strike rate and Abhishek's 2024-era strike rate are each measured against their own league.
const PLAYER_DATA=[
// ===== BATTERS =====
["Virat Kohli","IND","2008–26","B",96,88,97,40,32,44,30,1,"RCB"],
["AB de Villiers","SA","2008–21","B",92,97,88,30,28,30,78,1,"RCB"],
["Chris Gayle","WI","2009–21","B",89,99,82,50,48,54,30,1,"RCB"],
["David Warner","AUS","2009–24","B",92,90,93,30,28,30,30,1,"SRH"],
["Suryakumar Yadav","IND","2012–26","B",88,95,85,30,28,30,30,1,"MI"],
["Suresh Raina","IND","2008–21","B",89,89,93,56,54,60,30,1,"CSK"],
["Rohit Sharma","IND","2008–26","B",87,90,82,52,50,54,30,1,"MI"],
["Shubman Gill","IND","2018–26","B",91,85,91,30,28,30,30,1,"GT"],
["Vaibhav Sooryavanshi","IND","2025–26","B",87,99,80,30,28,30,30,2,"RR"],
["Yashasvi Jaiswal","IND","2020–26","B",88,93,82,30,28,30,30,2,"RR"],
["Sai Sudharsan","IND","2022–26","B",90,84,92,30,28,30,30,2,"GT"],
["Travis Head","AUS","2016–26","B",86,96,79,52,48,54,30,2,"SRH"],
["Abhishek Sharma","IND","2018–26","B",83,97,74,60,58,58,30,2,"SRH"],
["Shreyas Iyer","IND","2015–26","B",87,88,85,30,28,30,30,2,"PBKS"],
["Faf du Plessis","SA","2012–25","B",88,85,88,30,28,30,30,2,"CSK"],
["Virender Sehwag","IND","2008–15","B",85,96,76,48,46,50,30,2,"DC"],
["David Miller","SA","2012–26","B",84,92,82,30,28,30,30,2,"GT"],
["Ruturaj Gaikwad","IND","2019–26","B",89,82,88,30,28,30,30,2,"CSK"],
["Shikhar Dhawan","IND","2008–24","B",88,80,91,30,28,30,30,2,"SRH"],
["Sachin Tendulkar","IND","2008–13","B",89,80,87,40,40,40,30,2,"MI"],
["Kane Williamson","NZ","2015–24","B",89,79,89,40,40,42,30,3,"SRH"],
["Matthew Hayden","AUS","2008–10","B",87,88,82,30,28,30,30,3,"CSK"],
["Michael Hussey","AUS","2008–13","B",88,80,91,30,28,30,30,3,"CSK"],
["Shaun Marsh","AUS","2008–17","B",88,82,88,30,28,30,30,3,"PBKS"],
["Gautam Gambhir","IND","2008–18","B",87,79,89,30,28,30,30,3,"KKR"],
["Robin Uthappa","IND","2008–22","B",85,86,82,30,28,30,62,3,"KKR"],
["Ambati Rayudu","IND","2010–23","B",84,84,82,30,28,30,55,3,"MI"],
["Ajinkya Rahane","IND","2008–26","B",85,80,84,30,28,30,30,3,"RR"],
["Devon Conway","NZ","2022–25","B",87,84,87,30,28,30,40,3,"CSK"],
["Tilak Varma","IND","2022–26","B",86,88,85,54,50,56,30,3,"MI"],
["Rinku Singh","IND","2018–26","B",83,90,84,30,28,30,30,3,"KKR"],
["Rajat Patidar","IND","2021–26","B",84,91,80,30,28,30,30,3,"RCB"],
["Shivam Dube","IND","2019–26","B",82,94,80,52,50,50,30,3,"CSK"],
["Mitchell Marsh","AUS","2010–26","B",84,89,78,60,56,56,30,3,"LSG"],
["Tim David","AUS","2021–26","B",80,95,78,30,28,30,30,3,"RCB"],
["Priyansh Arya","IND","2025–26","B",82,95,76,30,28,30,30,3,"PBKS"],
["Lendl Simmons","WI","2014–17","B",86,83,86,30,28,30,30,4,"MI"],
["Kevin Pietersen","ENG","2009–16","B",86,87,78,48,46,48,30,4,"DC"],
["Hashim Amla","SA","2016–17","B",88,82,86,30,28,30,30,4,"PBKS"],
["Brad Hodge","AUS","2008–14","B",85,84,85,52,50,52,30,3,"RR"],
["Dewald Brevis","SA","2022–26","B",80,93,74,40,40,40,30,4,"CSK"],
["Shashank Singh","IND","2017–26","B",80,90,80,30,28,30,30,4,"PBKS"],
["Prithvi Shaw","IND","2018–24","B",82,91,72,30,28,30,30,4,"DC"],
["Shimron Hetmyer","WI","2019–26","B",80,91,76,30,28,30,30,4,"RR"],
["Aiden Markram","SA","2019–26","B",84,84,82,60,56,62,30,3,"LSG"],
["Riyan Parag","IND","2019–26","B",82,88,77,58,58,56,30,3,"RR"],
["Venkatesh Iyer","IND","2021–26","B",82,87,78,56,54,54,30,4,"KKR"],
["Chris Lynn","AUS","2014–19","B",80,91,74,30,28,30,30,4,"KKR"],
["Nitish Rana","IND","2016–26","B",82,86,80,56,52,56,30,4,"KKR"],
["Dwayne Smith","WI","2009–19","B",80,90,74,62,60,58,30,3,"CSK"],
["Mahela Jayawardene","SL","2008–13","B",86,80,82,30,28,30,40,4,"PBKS"],
["Mayank Agarwal","IND","2011–25","B",83,85,77,30,28,30,30,4,"PBKS"],
["Steve Smith","AUS","2012–21","B",86,78,85,40,40,40,30,4,"RPS"],
["Jake Fraser-McGurk","AUS","2024–25","B",76,97,66,30,28,30,30,4,"DC"],
["Devdutt Padikkal","IND","2020–26","B",84,82,80,30,28,30,30,4,"RCB"],
["Murali Vijay","IND","2009–20","B",84,82,78,30,28,30,30,4,"CSK"],
["Rachin Ravindra","NZ","2024–26","B",82,85,76,58,56,60,30,4,"CSK"],
["David Hussey","AUS","2008–14","B",81,85,78,56,52,58,30,4,"PBKS"],
["Rahul Tripathi","IND","2017–25","B",81,86,76,30,28,30,30,4,"KKR"],
["Ashutosh Sharma","IND","2024–26","B",76,93,72,30,28,30,30,4,"DC"],
["Tillakaratne Dilshan","SL","2008–13","B",82,84,77,60,56,62,40,4,"RCB"],
["Jason Roy","ENG","2017–23","B",80,88,73,30,28,30,30,4,"KKR"],
["Sherfane Rutherford","WI","2019–26","B",77,91,73,52,50,50,30,4,"GT"],
["Aaron Finch","AUS","2010–22","B",80,87,74,30,28,30,30,4,"GL"],
["Evin Lewis","WI","2018–21","B",78,90,70,30,28,30,30,4,"MI"],
["Ayush Mhatre","IND","2025–26","B",78,91,70,30,28,30,30,4,"CSK"],
["Cameron White","AUS","2008–13","B",80,85,76,48,46,46,30,4,"DEC"],
["Ross Taylor","NZ","2008–14","B",80,86,74,30,28,30,30,4,"RCB"],
["Manish Pandey","IND","2008–26","B",83,79,82,30,28,30,30,4,"SRH"],
["Ayush Badoni","IND","2022–26","B",78,87,75,44,42,44,30,4,"LSG"],
["Kyle Mayers","WI","2023","B",76,89,70,58,56,56,30,4,"LSG"],
["Nehal Wadhera","IND","2023–26","B",78,86,75,30,28,30,30,4,"PBKS"],
["Rovman Powell","WI","2019–25","B",74,93,68,48,44,44,30,4,"DC"],
["Herschelle Gibbs","SA","2008–12","B",80,83,74,30,28,30,30,4,"DEC"],
["Karun Nair","IND","2013–25","B",80,83,74,30,28,30,30,4,"DC"],
["Shahrukh Khan","IND","2021–25","B",74,91,70,30,28,30,30,4,"PBKS"],
["Graeme Smith","SA","2008–11","B",82,78,80,40,40,40,30,4,"RR"],
["Angkrish Raghuvanshi","IND","2024–26","B",78,85,72,30,28,30,30,4,"KKR"],
["S Badrinath","IND","2008–13","B",82,76,83,30,28,30,30,4,"CSK"],
["Rahul Dravid","IND","2008–13","B",85,72,85,30,28,30,40,4,"RR"],
["Deepak Hooda","IND","2015–25","B",78,85,72,62,58,62,30,4,"LSG"],
["Abdul Samad","IND","2020–26","B",73,92,68,48,46,46,30,4,"SRH"],
["Saurabh Tiwary","IND","2008–21","B",79,82,76,30,28,30,30,4,"MI"],
["Kedar Jadhav","IND","2010–23","B",79,82,75,58,54,60,30,4,"CSK"],
["Paul Valthaty","IND","2009–13","B",78,86,68,30,28,30,30,4,"PBKS"],
["Owais Shah","ENG","2008–12","B",78,82,74,30,28,30,30,4,"DC"],
["Mandeep Singh","IND","2010–23","B",79,79,76,30,28,30,30,4,"PBKS"],
["Manoj Tiwary","IND","2008–18","B",80,78,78,48,44,48,30,4,"KKR"],
["Sourav Ganguly","IND","2008–12","B",80,76,76,58,52,58,30,4,"KKR"],
["Manan Vohra","IND","2013–23","B",76,82,70,30,28,30,30,4,"PBKS"],
// ===== FAST BOWLERS =====
["Jasprit Bumrah","IND","2013–26","F",30,38,28,95,93,96,30,1,"MI"],
["Lasith Malinga","SL","2009–19","F",35,48,30,95,96,92,30,1,"MI"],
["Bhuvneshwar Kumar","IND","2011–26","F",45,48,46,91,88,93,30,1,"SRH"],
["Kagiso Rabada","SA","2017–26","F",42,50,38,95,88,85,30,1,"DC"],
["Jofra Archer","ENG","2018–26","F",40,66,34,90,88,86,30,2,"RR"],
["Dale Steyn","SA","2008–20","F",42,46,40,89,86,93,30,2,"SRH"],
["Trent Boult","NZ","2015–26","F",30,36,26,91,88,87,30,2,"MI"],
["Josh Hazlewood","AUS","2020–26","F",28,30,28,90,82,91,30,2,"RCB"],
["Pat Cummins","AUS","2014–26","F",60,84,52,87,84,80,30,2,"SRH"],
["Harshal Patel","IND","2012–25","F",48,62,42,91,94,78,30,2,"RCB"],
["Mohammed Shami","IND","2013–25","F",32,36,28,91,85,84,30,2,"GT"],
["Arshdeep Singh","IND","2019–26","F",30,34,28,90,89,82,30,2,"PBKS"],
["Sohail Tanvir","PAK","2008","F",40,48,36,88,84,86,30,3,"RR"],
["Zaheer Khan","IND","2008–17","F",38,40,36,86,87,86,30,3,"MI"],
["Ashish Nehra","IND","2008–17","F",28,30,26,88,84,85,30,3,"CSK"],
["Mustafizur Rahman","BAN","2016–25","F",22,24,20,84,92,85,30,3,"SRH"],
["Matheesha Pathirana","SL","2022–26","F",20,22,18,88,90,80,30,3,"CSK"],
["Morne Morkel","SA","2009–18","F",30,36,28,88,82,85,30,3,"DC"],
["Mitchell Starc","AUS","2014–26","F",40,52,32,89,87,78,30,3,"KKR"],
["Mohit Sharma","IND","2013–25","F",30,34,28,86,89,80,30,3,"CSK"],
["Deepak Chahar","IND","2016–26","F",50,62,44,87,86,80,30,3,"CSK"],
["Prasidh Krishna","IND","2018–26","F",26,28,24,87,84,80,30,3,"GT"],
["Mohammed Siraj","IND","2017–26","F",22,24,20,86,82,82,30,3,"RCB"],
["Marco Jansen","SA","2021–26","F",60,80,54,84,80,78,30,4,"PBKS"],
["Sandeep Sharma","IND","2013–26","F",28,30,26,85,84,86,30,4,"RR"],
["Praveen Kumar","IND","2008–17","F",48,60,40,82,86,88,30,3,"RCB"],
["RP Singh","IND","2008–16","F",30,32,28,87,84,80,30,4,"DEC"],
["Glenn McGrath","AUS","2008","F",24,24,24,82,74,94,30,4,"DC"],
["Lungi Ngidi","SA","2018–25","F",24,28,22,86,80,82,30,4,"CSK"],
["Doug Bollinger","AUS","2010–12","F",24,26,22,85,78,84,30,4,"CSK"],
["Anrich Nortje","SA","2020–26","F",28,32,26,87,82,78,30,4,"DC"],
["Mitchell Johnson","AUS","2013–17","F",48,64,38,86,84,78,30,4,"MI"],
["Andrew Tye","AUS","2017–23","F",36,44,30,86,92,72,30,4,"PBKS"],
["T Natarajan","IND","2017–25","F",24,26,22,84,85,80,30,4,"SRH"],
["Dirk Nannes","AUS","2009–11","F",20,22,20,85,80,82,30,4,"DC"],
["Shardul Thakur","IND","2015–26","F",50,70,44,84,86,72,30,4,"CSK"],
["Lockie Ferguson","NZ","2017–25","F",30,38,26,86,82,78,30,4,"KKR"],
["Brett Lee","AUS","2008–14","F",48,60,40,82,82,84,30,4,"KKR"],
["Mohsin Khan","IND","2022–24","F",30,34,26,82,82,84,30,4,"LSG"],
["Anshul Kamboj","IND","2024–26","F",36,44,30,84,80,82,30,4,"CSK"],
["Mayank Yadav","IND","2024–25","F",20,22,18,85,80,80,30,4,"LSG"],
["Harshit Rana","IND","2022–26","F",40,50,34,85,84,76,30,4,"KKR"],
["Mitchell McClenaghan","NZ","2015–19","F",30,38,26,85,84,76,30,4,"MI"],
["Ryan Harris","AUS","2009–12","F",36,40,32,83,80,82,30,4,"DEC"],
["Khaleel Ahmed","IND","2018–26","F",22,24,20,84,80,80,30,4,"CSK"],
["Dhawal Kulkarni","IND","2008–20","F",32,36,28,82,80,83,30,4,"RR"],
["Avesh Khan","IND","2017–26","F",30,34,26,84,82,78,30,4,"LSG"],
["Naveen-ul-Haq","AFG","2023–24","F",30,36,26,82,86,78,30,4,"LSG"],
["Vinay Kumar","IND","2008–18","F",36,40,32,83,82,78,30,4,"RCB"],
["Nathan Ellis","AUS","2021–25","F",36,44,30,82,86,76,30,4,"PBKS"],
["Umesh Yadav","IND","2010–24","F",36,46,28,84,78,78,30,4,"KKR"],
["Mark Wood","ENG","2023","F",30,36,26,85,80,74,30,4,"LSG"],
["Munaf Patel","IND","2008–17","F",28,30,26,80,76,86,30,4,"MI"],
["Jaydev Unadkat","IND","2010–25","F",36,40,30,82,84,76,30,4,"RPS"],
["Chris Jordan","ENG","2016–23","F",48,60,40,82,84,72,30,4,"PBKS"],
["Siddarth Kaul","IND","2016–22","F",24,26,22,82,80,78,30,4,"SRH"],
["Yash Dayal","IND","2022–26","F",24,26,22,81,80,80,30,4,"RCB"],
["Jason Behrendorff","AUS","2019–23","F",22,24,20,82,78,78,30,4,"MI"],
["Nathan Coulter-Nile","AUS","2013–22","F",44,58,36,82,80,76,30,4,"MI"],
["Sreenath Aravind","IND","2011–16","F",22,24,20,82,80,76,30,4,"RCB"],
["Mukesh Kumar","IND","2023–26","F",22,24,20,81,80,77,30,4,"DC"],
["Siddharth Trivedi","IND","2008–13","F",28,30,26,80,76,82,30,4,"RR"],
["Lakshmipathy Balaji","IND","2008–14","F",30,34,26,80,80,78,30,4,"CSK"],
["Prince Yadav","IND","2025–26","F",24,28,20,81,78,78,30,4,"LSG"],
["Vaibhav Arora","IND","2022–26","F",26,30,22,81,80,76,30,4,"KKR"],
["Alzarri Joseph","WI","2019–24","F",32,40,26,82,80,74,30,4,"MI"],
["Shaun Tait","AUS","2010–13","F",22,26,18,82,80,74,30,4,"RR"],
["Chetan Sakariya","IND","2021–23","F",24,26,22,80,80,74,30,4,"RR"],
["Ishant Sharma","IND","2008–25","F",26,28,24,80,76,80,30,4,"DC"],
["Rasikh Salam","IND","2019–26","F",24,28,20,80,80,76,30,4,"RCB"],
["Akash Madhwal","IND","2023–25","F",22,24,20,81,80,74,30,4,"MI"],
["Tushar Deshpande","IND","2020–26","F",28,34,24,82,80,72,30,4,"CSK"],
["Gerald Coetzee","SA","2024–25","F",34,44,28,81,80,70,30,4,"MI"],
["Kartik Tyagi","IND","2020–26","F",24,28,20,80,80,74,30,4,"RR"],
["Sreesanth","IND","2008–13","F",28,32,24,80,80,74,30,4,"PBKS"],
["Mukesh Choudhary","IND","2022–23","F",22,24,20,80,78,70,30,4,"CSK"],
["Shivam Mavi","IND","2018–23","F",36,44,30,80,78,74,30,4,"KKR"],
["Navdeep Saini","IND","2019–23","F",24,30,20,80,78,74,30,4,"RCB"],
["Ashok Dinda","IND","2008–17","F",18,20,16,80,78,72,30,4,"KKR"],
["Umran Malik","IND","2021–24","F",24,28,20,83,78,70,30,4,"SRH"],
// ===== SPINNERS =====
["Rashid Khan","AFG","2017–26","S",56,84,46,91,93,92,30,1,"GT"],
["Yuzvendra Chahal","IND","2013–26","S",18,20,16,94,90,82,30,1,"RCB"],
["Muttiah Muralitharan","SL","2008–14","S",28,32,24,87,92,92,30,2,"CSK"],
["Varun Chakravarthy","IND","2020–26","S",18,20,16,90,94,85,30,2,"KKR"],
["Ravichandran Ashwin","IND","2009–25","S",50,58,48,86,88,91,30,2,"CSK"],
["Harbhajan Singh","IND","2008–21","S",44,68,36,86,84,90,30,2,"MI"],
["Amit Mishra","IND","2008–24","S",30,34,26,89,88,86,30,2,"DC"],
["Shane Warne","AUS","2008–11","S",40,50,36,88,90,84,30,2,"RR"],
["Kuldeep Yadav","IND","2016–26","S",28,32,24,88,90,83,30,2,"DC"],
["Imran Tahir","SA","2014–21","S",18,20,16,89,90,84,30,3,"CSK"],
["Anil Kumble","IND","2008–10","S",30,32,30,87,82,91,30,3,"RCB"],
["Wanindu Hasaranga","SL","2021–26","S",44,70,36,88,90,80,30,3,"RCB"],
["Noor Ahmad","AFG","2023–26","S",20,24,18,89,90,82,30,3,"CSK"],
["Ravi Bishnoi","IND","2020–26","S",20,24,18,86,86,84,30,3,"LSG"],
["Pragyan Ojha","IND","2008–15","S",18,20,16,86,82,86,30,3,"DEC"],
["Piyush Chawla","IND","2008–24","S",36,50,30,86,86,82,30,3,"KKR"],
["Daniel Vettori","NZ","2008–12","S",50,50,50,82,80,90,30,4,"RCB"],
["Maheesh Theekshana","SL","2022–26","S",20,24,18,83,86,84,30,4,"CSK"],
["Samuel Badree","WI","2014–17","S",18,20,16,83,80,88,30,4,"RCB"],
["Mujeeb Ur Rahman","AFG","2018–21","S",20,22,18,82,88,82,30,4,"PBKS"],
["Brad Hogg","AUS","2012–16","S",30,36,26,84,86,80,30,4,"KKR"],
["Digvesh Rathi","IND","2025–26","S",16,18,14,82,84,84,30,4,"LSG"],
["Rahul Chahar","IND","2017–26","S",24,30,20,84,82,82,30,4,"MI"],
["Sai Kishore","IND","2022–26","S",30,40,26,83,80,85,30,4,"GT"],
["Adam Zampa","AUS","2016–24","S",22,26,18,84,84,80,30,4,"RPS"],
["Suyash Sharma","IND","2023–26","S",16,18,14,82,88,80,30,4,"RCB"],
["Pravin Tambe","IND","2013–16","S",20,22,18,82,82,84,30,4,"RR"],
["AM Ghazanfar","AFG","2026","S",18,20,16,82,86,80,30,4,"MI"],
["Shreyas Gopal","IND","2014–25","S",40,48,34,84,84,78,30,4,"RR"],
["Murali Kartik","IND","2008–14","S",22,24,20,81,78,87,30,4,"PWI"],
["Rahul Sharma","IND","2011–17","S",20,24,18,80,78,88,30,4,"PWI"],
["Shahbaz Nadeem","IND","2011–22","S",20,24,18,80,78,86,30,4,"SRH"],
["Sandeep Lamichhane","NEP","2018–19","S",18,20,16,80,84,76,30,4,"DC"],
["Johan Botha","SA","2009–14","S",40,44,40,80,76,85,30,4,"RR"],
["Karn Sharma","IND","2014–24","S",36,50,30,81,80,78,30,4,"CSK"],
["Mayank Markande","IND","2018–24","S",20,22,18,81,82,76,30,4,"MI"],
["Jayant Yadav","IND","2015–23","S",40,44,40,76,74,84,30,4,"MI"],
["Shadab Jakati","IND","2009–14","S",18,20,16,79,76,82,30,4,"CSK"],
["Iqbal Abdulla","IND","2011–19","S",30,34,28,78,76,82,30,4,"KKR"],
["Pawan Negi","IND","2012–21","S",40,60,34,78,76,80,30,4,"DC"],
["Krishnappa Gowtham","IND","2018–24","S",44,66,36,78,78,80,30,4,"RR"],
// ===== WICKETKEEPERS =====
["MS Dhoni","IND","2008–25","W",86,93,90,25,25,25,96,1,"CSK"],
["Jos Buttler","ENG","2016–26","W",90,95,84,25,25,25,84,1,"RR"],
["KL Rahul","IND","2013–26","W",91,86,92,25,25,25,80,1,"LSG"],
["Heinrich Klaasen","SA","2018–26","W",86,97,84,25,25,25,82,2,"SRH"],
["Quinton de Kock","SA","2013–25","W",87,89,82,25,25,25,86,2,"MI"],
["Nicholas Pooran","WI","2019–26","W",82,97,76,25,25,25,74,2,"LSG"],
["Rishabh Pant","IND","2016–26","W",85,92,78,25,25,25,80,2,"DC"],
["Adam Gilchrist","AUS","2008–13","W",84,92,74,25,25,25,90,2,"DEC"],
["Sanju Samson","IND","2013–26","W",85,90,80,25,25,25,82,2,"RR"],
["Phil Salt","ENG","2023–26","W",82,95,77,25,25,25,80,3,"RCB"],
["Jonny Bairstow","ENG","2019–25","W",84,91,79,25,25,25,82,3,"SRH"],
["Ishan Kishan","IND","2016–26","W",83,91,78,25,25,25,78,3,"MI"],
["Dinesh Karthik","IND","2008–24","W",81,87,80,25,25,25,87,3,"RCB"],
["Brendon McCullum","NZ","2008–18","W",81,91,73,25,25,25,82,3,"KKR"],
["Kumar Sangakkara","SL","2008–13","W",85,78,82,25,25,25,88,3,"DEC"],
["Tristan Stubbs","SA","2022–26","W",80,91,76,25,25,25,74,4,"DC"],
["Prabhsimran Singh","IND","2019–26","W",80,91,74,25,25,25,74,4,"PBKS"],
["Josh Inglis","AUS","2025–26","W",80,89,74,25,25,25,82,4,"PBKS"],
["Ryan Rickelton","SA","2025–26","W",80,88,76,25,25,25,80,4,"MI"],
["Dhruv Jurel","IND","2023–26","W",79,87,78,25,25,25,82,4,"RR"],
["Rahmanullah Gurbaz","AFG","2023–25","W",78,89,72,25,25,25,78,4,"KKR"],
["Jitesh Sharma","IND","2022–26","W",77,90,72,25,25,25,80,4,"RCB"],
["Wriddhiman Saha","IND","2008–24","W",79,81,76,25,25,25,90,4,"PBKS"],
["Abishek Porel","IND","2023–26","W",77,85,72,25,25,25,80,4,"DC"],
["Parthiv Patel","IND","2008–20","W",78,79,76,25,25,25,86,4,"RCB"],
["Sam Billings","ENG","2016–22","W",77,82,75,25,25,25,82,4,"CSK"],
["Matthew Wade","AUS","2011–24","W",76,82,72,25,25,25,84,4,"GT"],
["Mark Boucher","SA","2008–10","W",74,78,76,25,25,25,92,4,"RCB"],
["Naman Ojha","IND","2008–18","W",75,77,72,25,25,25,88,4,"SRH"],
["Manvinder Bisla","IND","2010–15","W",74,82,68,25,25,25,78,4,"KKR"],
// ===== ALL-ROUNDERS =====
["Sunil Narine","WI","2012–26","A",68,94,58,89,94,92,30,1,"KKR"],
["Shane Watson","AUS","2008–20","A",85,88,82,82,78,80,30,1,"RR"],
["Andre Russell","WI","2014–25","A",76,99,72,87,86,74,30,1,"KKR"],
["Dwayne Bravo","WI","2008–22","A",72,82,72,87,92,76,30,1,"CSK"],
["Ravindra Jadeja","IND","2008–26","A",78,84,80,84,76,89,30,1,"CSK"],
["Hardik Pandya","IND","2015–26","A",80,90,76,80,80,76,30,1,"MI"],
["Kieron Pollard","WI","2010–22","A",78,94,78,72,72,70,30,2,"MI"],
["Axar Patel","IND","2014–26","A",76,84,76,82,76,89,30,2,"DC"],
["Glenn Maxwell","AUS","2012–25","A",78,96,64,76,76,76,30,2,"RCB"],
["Yusuf Pathan","IND","2008–19","A",76,95,70,76,72,80,30,2,"KKR"],
["Jacques Kallis","SA","2008–14","A",86,74,87,80,74,82,30,2,"KKR"],
["Marcus Stoinis","AUS","2016–26","A",79,90,74,74,72,72,30,3,"LSG"],
["Krunal Pandya","IND","2016–26","A",76,84,74,80,76,86,30,3,"MI"],
["Cameron Green","AUS","2023–26","A",80,86,76,76,74,72,30,3,"MI"],
["Sam Curran","ENG","2019–26","A",74,82,72,82,84,76,30,3,"PBKS"],
["Moeen Ali","ENG","2018–25","A",78,88,70,80,78,82,30,3,"CSK"],
["Chris Morris","SA","2013–21","A",66,90,62,84,82,76,30,3,"RR"],
["Liam Livingstone","ENG","2019–25","A",76,95,64,74,78,72,30,3,"PBKS"],
["Ben Stokes","ENG","2017–23","A",80,84,72,78,76,72,30,3,"RPS"],
["Shakib Al Hasan","BAN","2011–23","A",70,78,68,80,78,86,30,3,"KKR"],
["Jason Holder","WI","2013–26","A",62,82,58,84,80,80,30,3,"SRH"],
["JP Duminy","SA","2009–17","A",82,80,82,72,70,76,30,3,"DC"],
["Mohammad Nabi","AFG","2017–24","A",68,82,64,80,76,86,30,3,"SRH"],
["James Faulkner","AUS","2011–17","A",68,84,66,82,86,74,30,3,"RR"],
["Sanath Jayasuriya","SL","2008–10","A",78,90,68,70,68,74,30,3,"MI"],
["Will Jacks","ENG","2024–26","A",78,90,68,70,70,72,30,3,"MI"],
["Andrew Symonds","AUS","2008–11","A",78,86,74,72,72,74,30,4,"DEC"],
["Yuvraj Singh","IND","2008–19","A",78,86,72,74,72,76,30,4,"PBKS"],
["Shaun Pollock","SA","2008","A",64,76,62,80,74,88,30,4,"MI"],
["Albie Morkel","SA","2008–16","A",72,90,68,80,78,78,30,4,"CSK"],
["Nitish Kumar Reddy","IND","2024–26","A",78,86,74,70,68,70,30,4,"SRH"],
["Washington Sundar","IND","2017–26","A",76,78,74,78,74,84,30,4,"SRH"],
["Irfan Pathan","IND","2008–17","A",66,74,64,80,80,80,30,4,"PBKS"],
["Mitchell Santner","NZ","2019–26","A",60,72,56,80,76,86,30,4,"CSK"],
["Rahul Tewatia","IND","2014–26","A",74,88,72,76,74,76,30,4,"GT"],
["Cooper Connolly","AUS","2026","A",76,86,70,72,72,74,30,4,"PBKS"],
["Azmatullah Omarzai","AFG","2024–26","A",66,84,60,80,78,76,30,4,"PBKS"],
["Jamie Overton","ENG","2025–26","A",68,88,62,80,78,74,30,4,"CSK"],
["Ryan ten Doeschate","NED","2011–15","A",76,82,74,74,72,76,30,4,"KKR"],
["Kevon Cooper","WI","2012–13","A",56,74,50,80,80,80,30,4,"RR"],
["Shahbaz Ahmed","IND","2020–26","A",72,78,70,78,74,80,30,4,"RCB"],
["Daniel Christian","AUS","2011–21","A",70,84,64,78,78,76,30,4,"RCB"],
["Azhar Mahmood","PAK","2012–15","A",68,82,64,78,76,78,30,4,"PBKS"],
["Vijay Shankar","IND","2014–25","A",74,84,70,70,68,72,30,4,"GT"],
["Thisara Perera","SL","2011–16","A",64,88,56,78,78,74,30,4,"MI"],
["Rishi Dhawan","IND","2013–24","A",64,74,62,78,74,78,30,4,"PBKS"],
["Carlos Brathwaite","WI","2016–19","A",62,92,52,78,78,72,30,4,"DC"],
["Romario Shepherd","WI","2022–26","A",64,96,56,76,76,70,30,4,"RCB"],
["Stuart Binny","IND","2010–19","A",70,82,66,76,74,76,30,4,"RR"],
["Rajat Bhatia","IND","2008–17","A",62,68,62,78,76,82,30,4,"KKR"],
["Ben Cutting","AUS","2014–19","A",64,90,56,76,74,72,30,4,"SRH"],
["Darren Sammy","WI","2012–15","A",64,88,58,74,72,72,30,4,"SRH"],
];

/* ============ THE HAMMER — IPL Edition ============ */

const ROLE_NAMES = { B: "Batter", F: "Fast Bowler", S: "Spinner", W: "Wicketkeeper", A: "All-Rounder" };
const ROLE_ORDER = ["B", "F", "S", "W", "A"];
// Two formats. "XI": buy exactly a playing XI on the classic ₹90 Cr purse.
// "Full squad": buy 25 on the real IPL purse of ₹120 Cr — the best XI is picked from the squad for every match.
const MODES = {
  11: { squad: 11, purse: 90, label: "Playing XI", blurb: "11 players · every one plays" },
  25: { squad: 25, purse: 120, label: "Full squad", blurb: "25 players · best XI picked each match" },
};
const XI_SIZE = 11;
const MIN_BASE = 0.75; // cheapest base price in the pool
const sqOf = st => (st && st.squadSize) || 11;
const purseOf = st => (st && st.purse) || MODES[sqOf(st)].purse;
// Full-squad mode, like the real IPL: you must always keep enough purse to fill your remaining slots at base price
const reserveFor = (st, team) => sqOf(st) > XI_SIZE ? MIN_BASE * Math.max(0, sqOf(st) - team.squad.length - 1) : 0;
const maxBidFor = (st, team) => Math.round((team.budget - reserveFor(st, team)) * 100) / 100;
const BASE_BY_TIER = { 1: 2, 2: 1.5, 3: 1, 4: 0.75 };
const TEAM_COLORS = ["#e9b64f", "#4fa3e9", "#e95c4f", "#5cd08a", "#c77dff", "#ff9e5c", "#5ce0d8", "#f26fb1", "#a8c94f", "#8f9bff"];
// Batting eligibility — canT = can bat 1-3, canM = 4-5, canX = death-capable 6-7.
const POS_TOP = new Set(["Virat Kohli","Chris Gayle","AB de Villiers","David Warner","Suryakumar Yadav","Suresh Raina","Rohit Sharma","Shubman Gill","Vaibhav Sooryavanshi","Yashasvi Jaiswal","Sai Sudharsan","Travis Head","Abhishek Sharma","Shreyas Iyer","Faf du Plessis","Virender Sehwag","Ruturaj Gaikwad","Shikhar Dhawan","Sachin Tendulkar","Kane Williamson","Matthew Hayden","Michael Hussey","Shaun Marsh","Gautam Gambhir","Robin Uthappa","Ambati Rayudu","Ajinkya Rahane","Devon Conway","Tilak Varma","Rajat Patidar","Mitchell Marsh","Priyansh Arya","Lendl Simmons","Kevin Pietersen","Hashim Amla","Prithvi Shaw","Aiden Markram","Venkatesh Iyer","Chris Lynn","Nitish Rana","Dwayne Smith","Mahela Jayawardene","Mayank Agarwal","Steve Smith","Jake Fraser-McGurk","Devdutt Padikkal","Murali Vijay","Rachin Ravindra","Rahul Tripathi","Tillakaratne Dilshan","Jason Roy","Aaron Finch","Evin Lewis","Ayush Mhatre","Ross Taylor","Kyle Mayers","Herschelle Gibbs","Karun Nair","Graeme Smith","Angkrish Raghuvanshi","Rahul Dravid","Paul Valthaty","Owais Shah","Mandeep Singh","Sourav Ganguly","Manan Vohra","Manish Pandey",
  "Jos Buttler","KL Rahul","Quinton de Kock","Adam Gilchrist","Sanju Samson","Phil Salt","Jonny Bairstow","Ishan Kishan","Brendon McCullum","Kumar Sangakkara","Prabhsimran Singh","Josh Inglis","Ryan Rickelton","Rahmanullah Gurbaz","Wriddhiman Saha","Abishek Porel","Parthiv Patel","Matthew Wade","Naman Ojha","Manvinder Bisla",
  "Sunil Narine","Shane Watson","Jacques Kallis","Cameron Green","Moeen Ali","Sanath Jayasuriya","Will Jacks","Cooper Connolly"]);
// Openers who don't bat in the middle order
const POS_RIGID_T = new Set(["Chris Gayle","David Warner","Shubman Gill","Vaibhav Sooryavanshi","Yashasvi Jaiswal","Travis Head","Abhishek Sharma","Virender Sehwag","Shikhar Dhawan","Sachin Tendulkar","Matthew Hayden","Gautam Gambhir","Devon Conway","Priyansh Arya","Lendl Simmons","Prithvi Shaw","Chris Lynn","Dwayne Smith","Mayank Agarwal","Jake Fraser-McGurk","Murali Vijay","Jason Roy","Aaron Finch","Evin Lewis","Ayush Mhatre","Kyle Mayers","Paul Valthaty","Graeme Smith","Manan Vohra",
  "Quinton de Kock","Adam Gilchrist","Phil Salt","Jonny Bairstow","Brendon McCullum","Prabhsimran Singh","Ryan Rickelton","Rahmanullah Gurbaz","Parthiv Patel","Sunil Narine","Sanath Jayasuriya"]);
// Death-overs finishers (slots 6-7)
const POS_FIN = new Set(["AB de Villiers","David Miller","Rinku Singh","Shivam Dube","Tim David","Dewald Brevis","Shashank Singh","Shimron Hetmyer","Riyan Parag","Ashutosh Sharma","Sherfane Rutherford","Ayush Badoni","Nehal Wadhera","Rovman Powell","Shahrukh Khan","Abdul Samad","Brad Hodge","David Hussey","Cameron White","Kedar Jadhav","Saurabh Tiwary",
  "MS Dhoni","Heinrich Klaasen","Nicholas Pooran","Rishabh Pant","Dinesh Karthik","Tristan Stubbs","Dhruv Jurel","Jitesh Sharma","Mark Boucher",
  "Andre Russell","Kieron Pollard","Ravindra Jadeja","Hardik Pandya","Dwayne Bravo","Axar Patel","Glenn Maxwell","Yusuf Pathan","Marcus Stoinis","Krunal Pandya","Cameron Green","Sam Curran","Chris Morris","Liam Livingstone","Ben Stokes","Jason Holder","James Faulkner","Andrew Symonds","Yuvraj Singh","Albie Morkel","Rahul Tewatia","Jamie Overton","Thisara Perera","Daniel Christian","Carlos Brathwaite","Romario Shepherd","Ben Cutting","Darren Sammy","Mohammad Nabi","Ryan ten Doeschate","Vijay Shankar","Azmatullah Omarzai","Shahbaz Ahmed","Stuart Binny"]);
// Career No.7-9 hitters: lower order only, never the middle order
const POS_LOWER = new Set(["Dwayne Bravo","Chris Morris","James Faulkner","Jason Holder","Irfan Pathan","Mitchell Santner","Shaun Pollock","Rahul Tewatia","Jamie Overton","Thisara Perera","Carlos Brathwaite","Romario Shepherd","Ben Cutting","Darren Sammy","Kevon Cooper","Rishi Dhawan","Rajat Bhatia","Azhar Mahmood","Azmatullah Omarzai","Mohammad Nabi","Stuart Binny","Albie Morkel","Daniel Christian"]);
// All-rounders who bowl spin; every other all-rounder bowls pace
const AR_SPIN = new Set(["Sunil Narine","Ravindra Jadeja","Axar Patel","Glenn Maxwell","Yusuf Pathan","Krunal Pandya","Moeen Ali","Liam Livingstone","Shakib Al Hasan","JP Duminy","Mohammad Nabi","Sanath Jayasuriya","Will Jacks","Andrew Symonds","Yuvraj Singh","Washington Sundar","Mitchell Santner","Rahul Tewatia","Cooper Connolly","Shahbaz Ahmed"]);

const POS_NAMES = { T: "Top order", M: "Middle", X: "Finisher", L: "Lower order" };
function posLabel(p) {
  if (p.canT && p.canX) return "Floater (1–7)";
  if (p.canT && p.canM) return "Top/Middle";
  if (p.canM && p.canX) return "Middle/Finisher";
  if (p.canT) return "Top order";
  if (p.canX) return "Finisher";
  if (p.canM) return "Middle order";
  return "Lower order";
}
// Fit by ASSIGNED slot: the job defines the multiplier; the wrong player doing the job gets the off-slot curve instead
function slotFit(slot, ok, over) {
  const curve = slot === "T" ? (over < 6 ? 1.13 : over < 15 ? 0.98 : 0.90)
    : slot === "M" ? (over < 6 ? 0.96 : over < 15 ? 1.08 : 0.98)
    : slot === "X" ? (over < 6 ? 0.80 : over < 15 ? 1.00 : 1.28)
    : slot === "L" ? (over < 6 ? 0.85 : over < 15 ? 0.96 : 1.08)
    : 0.92;
  if (ok) return curve;
  return Math.min(curve, over >= 15 ? 0.80 : 0.92);
}
const TEAM_NAME_POOL = ["Nawabs", "Chargers", "Titans", "Riders", "Panthers", "Falcons", "Blasters", "Royals", "Gladiators", "Strikers"];

function mulberry32(a) { return function () { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

function expand(P) {
  return P.map((t, i) => {
    const [name, ctry, era, role, bs, bp, bc, ws, wv, wc, kp, tier, team] = t;
    const batT20 = 0.42 * bs + 0.40 * bp + 0.18 * bc;
    const bowlT20 = 0.48 * ws + 0.22 * wv + 0.30 * wc;
    const prim = Math.max(batT20, bowlT20), sec = Math.min(batT20, bowlT20);
    let ovr = prim + Math.max(0, sec - 45) * 0.18;
    if (role === "W") ovr += Math.max(0, kp - 80) * 0.10;
    ovr = Math.min(99, ovr);
    const canT = POS_TOP.has(name), canX = POS_FIN.has(name), canM = !POS_RIGID_T.has(name) && !POS_LOWER.has(name);
    const canL = role === "F" || role === "S" || role === "A" || canX;
    const bowlType = role === "F" ? "pace" : role === "S" ? "spin" : role === "A" ? (AR_SPIN.has(name) ? "spin" : "pace") : null;
    return { id: i, name, ctry, era, team, role, canT, canM, canX, canL, bowlType, bs, bp, bc, ws, wv, wc, kp, tier, base: BASE_BY_TIER[tier], batT20, bowlT20, ovr };
  });
}

// Auction order: cycle Batters → Fast → Spin → WK → All-Rounders, each set of 10, best sets first.
function buildOrder(players) {
  // Marquee set: the top 2 of every role face full purses together, like the real IPL's mixed marquee list
  const marquee = [];
  for (const r of ROLE_ORDER) {
    const best = players.filter(p => p.role === r).sort((a, b) => a.tier - b.tier || b.ovr - a.ovr || (b.batT20 + b.bowlT20) - (a.batT20 + a.bowlT20)).slice(0, 2);
    for (const p of best) marquee.push(p.id);
  }
  const mset = new Set(marquee);
  const byRole = {};
  for (const r of ROLE_ORDER) byRole[r] = players.filter(p => p.role === r && !mset.has(p.id)).sort((a, b) => a.tier - b.tier || b.ovr - a.ovr).map(p => p.id);
  const sets = { B: [], F: [], S: [], W: [], A: [] };
  for (const r of ROLE_ORDER) for (let i = 0; i < byRole[r].length; i += 10) sets[r].push(byRole[r].slice(i, i + 10));
  const order = [...marquee], labels = marquee.map(() => "The Marquee Set");
  let round = 0, remaining = true;
  while (remaining) {
    remaining = false;
    for (const r of ROLE_ORDER) {
      if (sets[r][round]) {
        remaining = true;
        const label = `${ROLE_NAMES[r]}s — Set ${round + 1}${round === 0 ? " (Marquee)" : ""}`;
        for (const id of sets[r][round]) { order.push(id); labels.push(label); }
      }
    }
    round++;
  }
  return { order, labels };
}

const fmtCr = v => v >= 1 ? `₹${(Math.round(v * 100) / 100).toFixed(2).replace(/\.?0+$/, "")} Cr` : `₹${Math.round(v * 100)} L`;
const bidStep = b => b < 2 ? 0.2 : b < 5 ? 0.25 : b < 10 ? 0.5 : 1;
const priceCurve = ovr => 0.22 * Math.exp((ovr - 58) / 8.4);

const TARGETS = { B: 3, F: 2, S: 2, W: 1, A: 3 }; // batting-capable B+W+A must cover the 7 batting slots
// Greedy XI batting-slot fill (mirrors projectXI's top-7 logic). Returns per-type filled counts.
function slotFillIds(ids, players) {
  const xs = ids.map(id => players[id]).sort((a, b) => b.batT20 - a.batT20);
  const used = new Set();
  const filled = { T: 0, M: 0, X: 0 };
  const grab = (test) => { for (const p of xs) { if (!used.has(p.id) && test(p)) { used.add(p.id); return true; } } return false; };
  for (const want of ["T", "T", "T", "M", "M", "X", "X"]) {
    if (want === "T") { if (grab(p => p.canT && !p.canX) || grab(p => p.canT)) filled.T++; }
    else if (want === "M") { const isM = p => p.canM && p.batT20 >= 60 && p.role !== "F" && p.role !== "S"; if (grab(p => isM(p) && !p.canX) || grab(isM)) filled.M++; }
    else { if (grab(p => p.canX)) filled.X++; }
  }
  return filled;
}
function slotFillCount(team, players, extraId) { return slotFillIds(extraId != null ? [...team.squad, extraId] : team.squad, players); }
function roleCount(team, players) { const c = { B: 0, F: 0, S: 0, W: 0, A: 0 }; for (const pid of team.squad) c[players[pid].role]++; return c; }
const canBowl = p => p.bowlT20 > 45 || p.role === "F" || p.role === "S" || p.role === "A";

/* ---- Best-XI selection (full-squad mode) ----
   Scores an XI the way the match engine plays it: batting weighted by how many balls each position
   tends to face (with the off-slot penalty), the top five bowlers' 20 overs, a sixth option as cover,
   and a keeper behind the stumps. A swap-based hill climb from two starting shapes finds the best eleven. */
const BAT_W = [1.4, 1.4, 1.3, 1.1, 1.0, 0.8, 0.7, 0.35, 0.2, 0.1, 0.05];
function xiScore(ids, players) {
  const slots = projectXI(ids, players);
  let s = 0;
  for (let i = 0; i < slots.length; i++) {
    const x = slots[i];
    const fit = x.ok ? 1 : x.slot === "X" ? 0.8 : x.slot === "T" ? 0.88 : 0.92;
    s += BAT_W[i] * x.p.batT20 * fit;
  }
  const bw = [];
  for (const id of ids) { const p = players[id]; if (canBowl(p)) bw.push(p.bowlT20); }
  bw.sort((a, b) => b - a);
  for (let k = 0; k < 6; k++) s += (k < 5 ? 1.6 : 0.4) * (bw[k] || 20);
  if (!ids.some(id => players[id].role === "W")) s -= 30;
  return s;
}
function climbXI(seed, squad, players) {
  let xi = seed.slice(), best = xiScore(xi, players), guard = 0;
  while (guard++ < 40) {
    const inXI = new Set(xi);
    const bench = squad.filter(id => !inXI.has(id));
    let bestSwap = null;
    for (let i = 0; i < xi.length; i++) for (const b of bench) {
      const cand = xi.slice(); cand[i] = b;
      const s = xiScore(cand, players);
      if (s > best + 1e-6) { best = s; bestSwap = cand; }
    }
    if (!bestSwap) break;
    xi = bestSwap;
  }
  return { xi, score: best };
}
const xiCache = new Map();
function playingXI(squad, players) {
  if (squad.length <= XI_SIZE) return squad.slice();
  const key = squad.slice().sort((a, b) => a - b).join(",");
  const hit = xiCache.get(key);
  if (hit) return hit;
  const ps = squad.map(id => players[id]).sort((a, b) => b.ovr - a.ovr);
  // seed 1: best keeper + best ten by rating
  const s1 = [];
  const kw = ps.find(p => p.role === "W"); if (kw) s1.push(kw.id);
  for (const p of ps) { if (s1.length >= XI_SIZE) break; if (!s1.includes(p.id)) s1.push(p.id); }
  // seed 2: a T20 template — keeper, best six bats, best four bowlers
  const s2 = kw ? [kw.id] : [];
  for (const p of ps.slice().sort((a, b) => b.batT20 - a.batT20)) { if (s2.length >= 7) break; if (!s2.includes(p.id)) s2.push(p.id); }
  for (const p of ps.slice().sort((a, b) => b.bowlT20 - a.bowlT20)) { if (s2.length >= XI_SIZE) break; if (!s2.includes(p.id)) s2.push(p.id); }
  const a = climbXI(s1, squad, players), b = climbXI(s2, squad, players);
  const res = (a.score >= b.score ? a.xi : b.xi);
  if (xiCache.size > 6000) xiCache.clear();
  xiCache.set(key, res);
  return res;
}
// Would this player walk into the team's current best XI? Returns the score gain and who makes way.
const starterCache = new Map();
function starterCheck(team, pl, players, state) {
  const key = `${state.seed}|${team.id}|${team.squad.length}|${pl.id}`;
  const hit = starterCache.get(key);
  if (hit) return hit;
  const cur = playingXI(team.squad, players);
  const base = xiScore(cur, players);
  let best = base, at = -1;
  for (let i = 0; i < cur.length; i++) { const c = cur.slice(); c[i] = pl.id; const s = xiScore(c, players); if (s > best) { best = s; at = i; } }
  let fitGain = 0;
  if (at >= 0) {
    const after = cur.slice(); after[at] = pl.id;
    const f0 = slotFillIds(cur, players), f1 = slotFillIds(after, players);
    fitGain = (f1.T + f1.M + f1.X) - (f0.T + f0.M + f0.X);
  }
  const res = { starter: at >= 0, gain: best - base, fitGain, out: at >= 0 ? cur[at] : null };
  if (starterCache.size > 20000) starterCache.clear();
  starterCache.set(key, res);
  return res;
}

function teamValue(team, pl, players, state) {
  return sqOf(state) > XI_SIZE ? teamValueSquad(team, pl, players, state) : teamValueXI(team, pl, players, state);
}
// The XI game's valuation (unchanged from the all-time Hammer).
function teamValueXI(team, pl, players, state) {
  const SQ = sqOf(state), BUDGET = purseOf(state);
  const slotsLeft = SQ - team.squad.length;
  if (slotsLeft <= 0) return 0;
  const counts = roleCount(team, players);
  const T = team.targets || TARGETS;
  const deficit = Math.max(0, T[pl.role] - counts[pl.role]);
  const unmet = ROLE_ORDER.reduce((s, r) => s + Math.max(0, T[r] - counts[r]), 0);
  // --- fit repair: does this player fix a broken batting slot in the projected XI? ---
  let posMul = 1, fitScarce = false, fitGain = 0;
  if (pl.batT20 >= 60 && (pl.canT || pl.canX || (pl.canM && pl.role !== "F" && pl.role !== "S"))) {
    const before = slotFillCount(team, players, null);
    const after = slotFillCount(team, players, pl.id);
    const gapBefore = 7 - (before.T + before.M + before.X);
    fitGain = (after.T + after.M + after.X) - (before.T + before.M + before.X);
    if (fitGain > 0) {
      posMul = 1 + 0.16 * Math.min(4, gapBefore); // the more broken the XI, the harder they chase the fix
      const wantCap = { T: 3, M: 2, X: 2 };
      for (const c of ["T", "M", "X"]) {
        const miss = wantCap[c] - before[c];
        if (miss > 0 && state.capLeft[c] <= miss * 3 + 2) {
          const provides = c === "T" ? pl.canT : c === "X" ? pl.canX : (pl.canM && pl.role !== "F" && pl.role !== "S");
          if (provides) { posMul += 0.45; fitScarce = true; }
        }
      }
    } else posMul = 0.65; // redundant coverage: nice, not needed
  }
  let flexSpec = 0;
  if (pl.role === "A" && deficit === 0 && counts.A < 4) {
    // a surplus all-rounder can still fill a specialist gap with their stronger suit
    flexSpec = pl.batT20 >= pl.bowlT20
      ? Math.max(0, T.B - counts.B)
      : Math.max(0, pl.bowlType === "spin" ? T.S - counts.S : T.F - counts.F);
  }
  let needMul = deficit > 0 ? 1 + 0.10 * deficit
    : flexSpec > 0 ? (1 + 0.10 * flexSpec) * 0.9
    : fitGain > 0 ? 0.95
    : (pl.role === "A" ? 0.8 : 0.5);
  if (unmet >= slotsLeft && deficit === 0 && flexSpec === 0 && fitGain === 0) needMul = 0.05; // must save slots for unmet roles
  if (unmet >= slotsLeft && (deficit > 0 || flexSpec > 0)) needMul += 0.35;
  const jitter = 0.72 + ((team.seedMix * (pl.id + 7)) % 97) / 97 * 0.50;
  let v = priceCurve(pl.ovr) * needMul * jitter * posMul;
  v = Math.min(v, BUDGET * 0.22 * (0.85 + jitter * 0.25)); // even the GOATs have a ceiling
  // pacing: if a team's spend is running ahead of its squad progress, cool its valuations
  const ahead = (team.spent / BUDGET) - (team.squad.length / SQ);
  v *= Math.max(0.25, Math.min(1.12, 1 - 2.1 * ahead));
  // scarcity: if few players of a needed role remain in pool, pay up
  if (deficit > 0 && state.poolLeft[pl.role] <= deficit + 2) v = Math.max(v, pl.base * 1.6);
  if (fitScarce) v = Math.max(v, pl.base * 1.7);
  if (deficit > 0 || flexSpec > 0) v = Math.max(v, pl.base * 1.05);
  const maxSpend = team.budget - 1.15 * Math.max(0, slotsLeft - 1);
  return Math.min(v, maxSpend);
}
// Full-squad valuation. The first eleven buys ARE the XI, so they're valued exactly like the XI game
// on ~85% of the purse. After that a player earns real money only by breaking into the best XI — the
// bigger the upgrade, the bigger the bid — while bench depth goes for little more than base price.
const CORE_SHARE = 0.85;
function teamValueSquad(team, pl, players, state) {
  const S = sqOf(state), P = purseOf(state);
  const slotsLeft = S - team.squad.length;
  if (slotsLeft <= 0) return 0;
  const k = team.squad.length;
  const counts = roleCount(team, players);
  const D = team.depth;
  const roleDef = Math.max(0, D[pl.role] - counts[pl.role]);
  const unmet = ROLE_ORDER.reduce((s, r) => s + Math.max(0, D[r] - counts[r]), 0);
  const jitter = 0.72 + ((team.seedMix * (pl.id + 7)) % 97) / 97 * 0.50;
  const depthNeed = roleDef > 0 || unmet === 0;
  let v;
  if (k < XI_SIZE) {
    // still assembling the XI: the XI game's logic, on the core share of the purse
    v = teamValueXI(team, pl, players, { ...state, squadSize: XI_SIZE, purse: P * CORE_SHARE });
  } else {
    const s = starterCheck(team, pl, players, state);
    v = 0;
    if (s.starter) {
      const upF = Math.max(0.2, Math.min(1, s.gain / 14));
      v = priceCurve(pl.ovr) * jitter * upF * (s.fitGain > 0 ? 1.15 : 1);
      v = Math.min(v, P * 0.22 * (0.85 + jitter * 0.25));
    }
    const plan = CORE_SHARE + (1 - CORE_SHARE) * (k - XI_SIZE) / (S - XI_SIZE);
    const ahead = team.spent / P - plan;
    v *= Math.max(0.25, Math.min(1.12, 1 - 2.1 * ahead));
  }
  // bench depth: worth a modest premium over base if the squad still needs the role
  const benchV = priceCurve(pl.ovr) * 0.16 * jitter * (depthNeed ? 1 : 0.35);
  v = Math.max(v, benchV);
  if (unmet >= slotsLeft && roleDef === 0) v = Math.min(v, pl.base * 0.5); // keep slots for roles still missing
  if (unmet >= slotsLeft && roleDef > 0) v *= 1.35;
  if (roleDef > 0 && state.poolLeft[pl.role] <= roleDef + 2) v = Math.max(v, pl.base * 1.6);
  if (depthNeed && k >= XI_SIZE) v = Math.max(v, pl.base * 1.02);
  const maxSpend = team.budget - (MIN_BASE + 0.05) * Math.max(0, slotsLeft - 1);
  return Math.min(v, maxSpend);
}

function newAuction(cfg) {
  const players = expand(PLAYER_DATA);
  const { order, labels } = buildOrder(players);
  const squadSize = MODES[cfg.squadSize] ? cfg.squadSize : 11;
  const purse = MODES[squadSize].purse;
  const teams = [];
  for (let i = 0; i < cfg.seats.length; i++) {
    const s = cfg.seats[i];
    const tr = mulberry32((cfg.seed ^ (i * 977)) | 0)();
    // three build philosophies, all covering the 7 batting slots (B+W+A >= 7) and 6+ bowling options
    const targets = tr < 0.50 ? { B: 3, F: 2, S: 2, W: 1, A: 3 }   // modern balance
      : tr < 0.75 ? { B: 3, F: 3, S: 1, W: 1, A: 3 }               // pace battery
      : { B: 4, F: 2, S: 2, W: 1, A: 2 };                          // batting depth
    // full-squad mode: the whole 25 also needs depth in every department (23 planned, 2 flexible)
    const depth = squadSize > XI_SIZE ? (tr < 0.50 ? { B: 7, F: 6, S: 4, W: 2, A: 4 }
      : tr < 0.75 ? { B: 7, F: 7, S: 3, W: 2, A: 4 }
      : { B: 8, F: 6, S: 3, W: 3, A: 3 }) : null;
    teams.push({ id: i, name: s.name, human: s.human, clientId: s.clientId || null, color: TEAM_COLORS[i], budget: purse, squad: [], spent: 0, prices: {}, seedMix: (cfg.seed + i * 131) | 0, targets, depth });
  }
  const poolLeft = { B: 0, F: 0, S: 0, W: 0, A: 0 };
  const capLeft = { T: 0, M: 0, X: 0 };
  for (const p of players) {
    poolLeft[p.role]++;
    if (p.canT) capLeft.T++;
    if (p.canM && p.batT20 >= 60 && p.role !== "F" && p.role !== "S") capLeft.M++;
    if (p.canX) capLeft.X++;
  }
  return {
    v: 0, code: cfg.code || null, seed: cfg.seed, phase: "auction", squadSize, purse,
    teams, order, labels, poolLeft, capLeft,
    i: 0, bid: players[order[0]].base, bidder: -1, deadline: Date.now() + 12000,
    sub: "live", holdUntil: 0, log: [], lastCpu: 0, passes: [], setPasses: {},
  };
}

function allFull(state) { return state.teams.every(t => t.squad.length >= sqOf(state)); }
const canAfford = (state, t, amt) => maxBidFor(state, t) >= amt - 1e-9;
const isCpu = t => !t.human || t.auto;

function setAuto(state, teamIdx, on) {
  const t = state.teams[teamIdx];
  if (!t || !t.human) return;
  t.auto = !!on; state.v++;
}

function setPaused(state, on) {
  if (state.phase !== "auction") return;
  if (on && !state.paused) { state.paused = true; state.pausedAt = Date.now(); state.v++; }
  else if (!on && state.paused) {
    const d = Date.now() - state.pausedAt;
    state.deadline += d; state.holdUntil += d;
    state.paused = false; state.v++;
  }
}

function resolveLot(state, players) {
  const pid = state.order[state.i];
  const pl = players[pid];
  if (state.bidder >= 0) {
    const t = state.teams[state.bidder];
    t.squad.push(pid); t.budget = Math.round((t.budget - state.bid) * 100) / 100; t.spent = Math.round((t.spent + state.bid) * 100) / 100; t.prices[pid] = state.bid;
    state.log.unshift({ pid, team: state.bidder, price: state.bid });
    state.sub = "sold";
  } else {
    state.log.unshift({ pid, team: -1, price: 0 });
    state.sub = "unsold";
  }
  state.poolLeft[pl.role]--;
  if (pl.canT) state.capLeft.T--;
  if (pl.canM && pl.batT20 >= 60 && pl.role !== "F" && pl.role !== "S") state.capLeft.M--;
  if (pl.canX) state.capLeft.X--;
  state.holdUntil = Date.now() + (state.bidder >= 0 ? 2000 : 1100);
}

function advanceLot(state, players) {
  state.i++;
  while (state.i < state.order.length) {
    const pl = players[state.order[state.i]];
    // skip lot silently if no team could possibly want it (all full, or nobody has budget/slot)
    const anyTaker = state.teams.some(t => t.squad.length < sqOf(state) && canAfford(state, t, pl.base));
    if (anyTaker && !allFull(state)) break;
    state.poolLeft[pl.role]--;
    if (pl.canT) state.capLeft.T--;
    if (pl.canM && pl.batT20 >= 60 && pl.role !== "F" && pl.role !== "S") state.capLeft.M--;
    if (pl.canX) state.capLeft.X--;
    state.i++;
  }
  if (state.i >= state.order.length || allFull(state)) { finishAuction(state, players); return; }
  const pl = players[state.order[state.i]];
  state.bid = pl.base; state.bidder = -1; state.sub = "live"; state.deadline = Date.now() + 12000;
  state.passes = [];
}

function finishAuction(state, players) {
  // auto-fill incomplete squads from unsold pool at base price
  const soldIds = new Set(); for (const t of state.teams) for (const pid of t.squad) soldIds.add(pid);
  const auctioned = new Set(state.order.slice(0, state.i));
  const unsold = players.filter(p => !soldIds.has(p.id)).sort((a, b) => b.ovr - a.ovr);
  for (const t of state.teams) {
    while (t.squad.length < sqOf(state) && unsold.length) {
      const counts = roleCount(t, players);
      const T = t.depth || t.targets || TARGETS;
      let pick = unsold.findIndex(p => Math.max(0, T[p.role] - counts[p.role]) > 0 && !soldIds.has(p.id));
      if (pick < 0) pick = 0;
      const p = unsold.splice(pick, 1)[0];
      soldIds.add(p.id);
      const price = Math.min(p.base, Math.max(0.2, t.budget));
      t.squad.push(p.id); t.budget = Math.round((t.budget - price) * 100) / 100; t.spent = Math.round((t.spent + price) * 100) / 100; t.prices[p.id] = price;
      state.log.unshift({ pid: p.id, team: t.id, price, fill: true });
    }
  }
  state.phase = "squads"; state.sub = "done";
}

const isSetPassed = (state, ti) => !!(state.setPasses && state.setPasses[ti] === state.labels[state.i]);

function humanPassSet(state, teamIdx) {
  if (state.phase !== "auction") return false;
  if (!state.teams[teamIdx]) return false;
  state.setPasses = state.setPasses || {};
  state.setPasses[teamIdx] = state.labels[state.i];
  if (state.bidder !== teamIdx && !state.passes.includes(teamIdx)) state.passes.push(teamIdx);
  state.v++;
  return true;
}

function humanRejoinSet(state, teamIdx) {
  if (state.setPasses) delete state.setPasses[teamIdx];
  state.passes = state.passes.filter(x => x !== teamIdx);
  state.v++;
}

function humanPass(state, teamIdx) {
  if (state.phase !== "auction" || state.sub !== "live") return false;
  const t = state.teams[teamIdx];
  if (!t || state.bidder === teamIdx || state.passes.includes(teamIdx)) return false;
  state.passes.push(teamIdx); state.v++;
  return true;
}

// Conclude the current lot instantly: CPUs bid it out among themselves, then the hammer falls.
function settleLot(state, players, rng) {
  let guard = 0;
  while (state.sub === "live" && guard++ < 500) {
    const pl = players[state.order[state.i]];
    const next = state.bidder < 0 ? state.bid : Math.round((state.bid + bidStep(state.bid)) * 100) / 100;
    const eligible = state.teams.filter(t => isCpu(t) && t.id !== state.bidder && t.squad.length < sqOf(state) && canAfford(state, t, next) && teamValue(t, pl, players, state) >= next);
    if (eligible.length) {
      const t = eligible[Math.floor(rng() * eligible.length)];
      state.bid = next; state.bidder = t.id;
    } else resolveLot(state, players);
  }
  state.v++;
}

function humanBid(state, teamIdx, players) {
  if (state.phase !== "auction" || state.sub !== "live") return false;
  const t = state.teams[teamIdx];
  if (!t || state.bidder === teamIdx || t.squad.length >= sqOf(state) || state.passes.includes(teamIdx) || isSetPassed(state, teamIdx)) return false;
  const next = state.bidder < 0 ? state.bid : Math.round((state.bid + bidStep(state.bid)) * 100) / 100;
  if (!canAfford(state, t, next)) return false;
  state.bid = next; state.bidder = teamIdx;
  state.deadline = Date.now() + 8000;
  state.v++;
  return true;
}

function tick(state, players, rng) {
  if (state.phase !== "auction" || state.paused) return;
  const now = Date.now();
  if (state.sub === "sold" || state.sub === "unsold") {
    if (now >= state.holdUntil) { advanceLot(state, players); state.v++; }
    return;
  }
  // if every human has passed / is full / can't afford / is on auto, and no live human holds the bid,
  // let the CPUs settle the lot instantly instead of running the clock down
  {
    const nxt = state.bidder < 0 ? state.bid : state.bid + bidStep(state.bid);
    const leaderHuman = state.bidder >= 0 && state.teams[state.bidder].human && !state.teams[state.bidder].auto && !isSetPassed(state, state.bidder);
    const humanCanAct = state.teams.some(t => t.human && !t.auto && t.id !== state.bidder && t.squad.length < sqOf(state) && canAfford(state, t, nxt) && !state.passes.includes(t.id) && !isSetPassed(state, t.id));
    if (!humanCanAct && !leaderHuman) { settleLot(state, players, rng); return; }
    if (!humanCanAct && leaderHuman) {
      // CPUs get one quick chance to respond, then the hammer falls fast
      state.deadline = Math.min(state.deadline, now + 2500);
    }
  }
  if (now >= state.deadline) { resolveLot(state, players); state.v++; return; }
  // CPU bidding pass (throttled)
  if (now - state.lastCpu < 650) return;
  state.lastCpu = now;
  const pl = players[state.order[state.i]];
  const next = state.bidder < 0 ? state.bid : Math.round((state.bid + bidStep(state.bid)) * 100) / 100;
  const timeLeft = state.deadline - now;
  const eligible = [];
  for (const t of state.teams) {
    if (!isCpu(t) || t.id === state.bidder || t.squad.length >= sqOf(state)) continue;
    const val = teamValue(t, pl, players, state);
    if (val >= next && canAfford(state, t, next)) eligible.push({ t, headroom: val / next });
  }
  if (!eligible.length) return;
  // urgency rises as the clock runs down; keener when far below value
  const urgency = timeLeft < 2500 ? 0.9 : timeLeft < 5000 ? 0.45 : 0.22;
  const cand = eligible[Math.floor(rng() * eligible.length)];
  const p = Math.min(0.97, urgency * Math.min(1.6, cand.headroom));
  if (rng() < p) {
    state.bid = next; state.bidder = cand.t.id;
    state.deadline = now + 6500 + rng() * 2000;
    state.v++;
  }
}

function fastForward(state, players, rng) {
  state.paused = false;
  // resolve the rest of the auction instantly (CPU-only endgame)
  let guard = 0;
  while (state.phase === "auction" && guard++ < 20000) {
    if (state.sub !== "live") { advanceLot(state, players); continue; }
    const pl = players[state.order[state.i]];
    const next = state.bidder < 0 ? state.bid : Math.round((state.bid + bidStep(state.bid)) * 100) / 100;
    const eligible = state.teams.filter(t => isCpu(t) && t.id !== state.bidder && t.squad.length < sqOf(state) && canAfford(state, t, next) && teamValue(t, pl, players, state) >= next);
    if (eligible.length) {
      const t = eligible[Math.floor(rng() * eligible.length)];
      state.bid = next; state.bidder = t.id;
    } else {
      resolveLot(state, players);
    }
  }
  state.v++;
}
/* ============ SEASON SIMULATION ============ */

// Slot-assignment XI: 1-3 top, 4-5 middle, 6-7 finishers, 8-9 lower order, 10-11 tail.
// Eligible players fill their slots best-first; floaters go wherever the squad needs them.
function projectXI(squad, players) {
  const xs = squad.map(id => players[id]);
  const byBat = xs.slice().sort((a, b) => b.batT20 - a.batT20);
  const used = new Set();
  const SLOTS = ["T","T","T","M","M","X","X","L","L","-","-"];
  const pick = (elig) => { for (const p of byBat) { if (!used.has(p.id) && elig(p)) { used.add(p.id); return p; } } return null; };
  // least-flexible-first: single-position players claim their slots before floaters get spent,
  // so a Middle/Finisher isn't burned at 4-5 while a middle-only batter squats in the finisher slot
  const pick2 = (strict, loose) => pick(strict) || pick(loose);
  const out = [];
  for (const slot of SLOTS.slice(0, xs.length)) {
    let p = null, ok = true;
    if (slot === "T") p = pick2(q => q.canT && !q.canX, q => q.canT);
    else if (slot === "M") p = pick2(q => q.canM && !q.canX && q.batT20 >= 60 && q.role !== "F" && q.role !== "S", q => q.canM && q.batT20 >= 60 && q.role !== "F" && q.role !== "S");
    else if (slot === "X") p = pick(q => q.canX);
    else if (slot === "L") p = pick(q => q.canL);
    if (!p) { p = pick(() => true); ok = slot === "-"; }
    if (!p) break;
    out.push({ p, slot, ok });
  }
  // within each band, better batters walk out first
  const band = s => s === "T" ? 0 : s === "M" ? 1 : s === "X" ? 2 : s === "L" ? 3 : 4;
  out.sort((a, b) => band(a.slot) - band(b.slot) || b.p.batT20 - a.p.batT20);
  return out;
}
function battingOrder(squad, players) { return projectXI(squad, players); }
function bowlingPool(squad, players) {
  return squad.map(id => players[id]).filter(p => p.bowlT20 > 45 || p.role === "F" || p.role === "S" || p.role === "A")
    .sort((a, b) => b.bowlT20 - a.bowlT20).slice(0, 6);
}

function simInnings(batTeam, bowlTeam, players, rng, target) {
  const orderW = battingOrder(batTeam.squad, players);
  const order = orderW.map(w => w.p);
  const slotOf = new Map(orderW.map(w => [w.p.id, w]));
  const pool = bowlingPool(bowlTeam.squad, players);
  const quota = new Map(pool.map(p => [p.id, 4]));
  const bat = new Map(order.map(p => [p.id, { r: 0, b: 0, out: false }]));
  const bowl = new Map(pool.map(p => [p.id, { b: 0, r: 0, w: 0 }]));
  let runs = 0, wkts = 0, balls = 0, nextIn = 2, prevBowler = null;
  let strikerP = order[0], nonStrikerP = order[1];
  const maxBalls = 120;
  while (balls < maxBalls && wkts < 10) {
    const over = Math.floor(balls / 6);
    let cands = pool.filter(p => quota.get(p.id) > 0 && p.id !== prevBowler);
    if (!cands.length) cands = pool.filter(p => p.id !== prevBowler);
    if (!cands.length) cands = pool;
    // weight toward better bowlers, save an ace for the death
    cands.sort((a, b) => b.bowlT20 - a.bowlT20);
    const bw = cands[Math.floor(Math.pow(rng(), 1.6) * cands.length)];
    quota.set(bw.id, (quota.get(bw.id) || 1) - 1);
    prevBowler = bw.id;
    for (let bb = 0; bb < 6 && balls < maxBalls && wkts < 10; bb++) {
      const st = strikerP;
      const fo = slotOf.get(st.id);
      const d = (st.batT20 * slotFit(fo.slot, fo.ok, over) - bw.bowlT20) / 100;
      let p4 = 0.11, p6 = 0.055, pW = 0.042, p1 = 0.36, p2 = 0.075, p3 = 0.005;
      p4 *= 1 + 1.5 * d; p6 *= 1 + 2.4 * d; pW *= Math.max(0.25, 1 - 1.9 * d);
      if (over < 6) { p4 *= 1.28; pW *= 1.05; }
      else if (over >= 15) { p6 *= 1.55; p4 *= 1.08; pW *= 1.38; }
      else { p6 *= 0.85; }
      if (target != null) {
        const need = target - runs, left = maxBalls - balls;
        const rrr = need / Math.max(1, left) * 6;
        if (rrr > 9) { p6 *= 1.3; p4 *= 1.15; pW *= 1.25; }
        else if (rrr < 6) { p6 *= 0.8; pW *= 0.85; }
      }
      if (rng() < 0.045) { runs += 1; if (bowl.has(bw.id)) bowl.get(bw.id).r += 1; continue; } // extras
      balls++;
      const s = bat.get(st.id); s.b++;
      const bwSt = bowl.get(bw.id); bwSt.b++;
      const tot = p4 + p6 + pW + p1 + p2 + p3;
      const p0 = Math.max(0.02, 1 - tot);
      let r = rng() * (tot + p0), out = false, sc = 0;
      if ((r -= pW) < 0) out = true;
      else if ((r -= p6) < 0) sc = 6;
      else if ((r -= p4) < 0) sc = 4;
      else if ((r -= p3) < 0) sc = 3;
      else if ((r -= p2) < 0) sc = 2;
      else if ((r -= p1) < 0) sc = 1;
      if (out) {
        wkts++; s.out = true; bwSt.w++;
        if (nextIn < order.length) { strikerP = order[nextIn]; nextIn++; }
      } else {
        runs += sc; s.r += sc; bwSt.r += sc;
        if (sc % 2 === 1) { const t = strikerP; strikerP = nonStrikerP; nonStrikerP = t; }
      }
      if (target != null && runs >= target) return pack();
      if (wkts >= 10) return pack();
    }
    { const t = strikerP; strikerP = nonStrikerP; nonStrikerP = t; }
  }
  return pack();
  function pack() {
    const card = order.map(p => ({ name: p.name, ...bat.get(p.id) })).filter(x => x.b > 0 || x.out).sort((a, b) => b.r - a.r);
    const fig = pool.map(p => ({ name: p.name, ...bowl.get(p.id) })).filter(x => x.b > 0).sort((a, b) => b.w - a.w || a.r - b.r);
    return { runs, wkts, balls, card, fig, batName: batTeam.name, perBat: order.map(p => ({ id: p.id, ...bat.get(p.id) })), perBowl: pool.map(p => ({ id: p.id, ...bowl.get(p.id) })) };
  }
}

function simMatch(A, B, players, rng) {
  const first = rng() < 0.5 ? [A, B] : [B, A];
  const i1 = simInnings(first[0], first[1], players, rng, null);
  const i2 = simInnings(first[1], first[0], players, rng, i1.runs + 1);
  let winner, margin;
  if (i2.runs > i1.runs) { winner = first[1].id; margin = `${10 - i2.wkts} wkt${10 - i2.wkts === 1 ? "" : "s"} (${Math.floor((120 - i2.balls) / 6)}.${(120 - i2.balls) % 6} ov left)`; }
  else if (i1.runs > i2.runs) { winner = first[0].id; margin = `${i1.runs - i2.runs} run${i1.runs - i2.runs === 1 ? "" : "s"}`; }
  else { winner = rng() < 0.5 ? first[0].id : first[1].id; margin = "Super Over"; }
  return { t1: first[0].id, t2: first[1].id, i1, i2, winner, margin };
}

function runSeason(allTeams, players, seed) {
  // in full-squad mode each franchise fields its best XI; the bench watches
  const teams = allTeams.map(t => ({ ...t, squad: playingXI(t.squad, players) }));
  const rng = mulberry32(seed ^ 0x9e3779b9);
  const n = teams.length;
  const fixtures = [];
  for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) { fixtures.push([a, b]); fixtures.push([b, a]); }
  for (let i = fixtures.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [fixtures[i], fixtures[j]] = [fixtures[j], fixtures[i]]; }
  const table = teams.map(t => ({ id: t.id, p: 0, w: 0, l: 0, pts: 0, rf: 0, bf: 0, ra: 0, ba: 0 }));
  const runsBy = {}, wktsBy = {};
  const credit = m => {
    for (const inn of [m.i1, m.i2]) {
      for (const x of inn.perBat) runsBy[x.id] = (runsBy[x.id] || 0) + x.r;
      for (const x of inn.perBowl) wktsBy[x.id] = (wktsBy[x.id] || 0) + (x.w || 0);
    }
  };
  const league = fixtures.map(([a, b]) => {
    const m = simMatch(teams[a], teams[b], players, rng);
    credit(m);
    for (const [tid, mine, opp] of [[m.t1, m.i1, m.i2], [m.t2, m.i2, m.i1]]) {
      const row = table.find(r => r.id === tid);
      row.p++; row.rf += mine.runs; row.bf += (mine.wkts >= 10 ? 120 : mine.balls); row.ra += opp.runs; row.ba += (opp.wkts >= 10 ? 120 : opp.balls);
      if (m.winner === tid) { row.w++; row.pts += 2; } else row.l++;
    }
    return m;
  });
  for (const r of table) r.nrr = (r.rf / Math.max(1, r.bf) - r.ra / Math.max(1, r.ba)) * 6;
  table.sort((a, b) => b.pts - a.pts || b.nrr - a.nrr);
  const playoffs = { semis: [], final: null };
  let champion;
  if (n <= 5) {
    const f = simMatch(teams[table[0].id], teams[table[1].id], players, rng); credit(f);
    playoffs.final = f; champion = f.winner;
  } else {
    const s1 = simMatch(teams[table[0].id], teams[table[3].id], players, rng); credit(s1);
    const s2 = simMatch(teams[table[1].id], teams[table[2].id], players, rng); credit(s2);
    playoffs.semis = [s1, s2];
    const f = simMatch(teams[s1.winner], teams[s2.winner], players, rng); credit(f);
    playoffs.final = f; champion = f.winner;
  }
  const orange = Object.entries(runsBy).sort((a, b) => b[1] - a[1])[0];
  const purple = Object.entries(wktsBy).sort((a, b) => b[1] - a[1])[0];
  return { league, table, playoffs, champion, orange: orange ? { pid: +orange[0], runs: orange[1] } : null, purple: purple ? { pid: +purple[0], wkts: purple[1] } : null };
}

/* ============ MULTIPLAYER (Firebase Realtime Database) ============ */
// State is stored as a single JSON string — RTDB silently strips empty
// arrays/objects, and the auction state is full of them (passes, squads,
// prices). One atomic string field sidesteps the whole class of bugs.
const serialize = s => s.teams ? { ...s, teams: s.teams.map(t => ({ ...t })) } : { ...s };
const writeState = (code, st) => fbSet(roomRef(code), { json: JSON.stringify(serialize(st)), t: Date.now() }).catch(() => { });
const parseState = v => { try { return v && v.json ? JSON.parse(v.json) : null; } catch { return null; } };
const readState = async code => { try { const s = await fbGet(roomRef(code)); return parseState(s.val()); } catch { return null; } };
const sendAction = (code, cid, a) => fbSet(actionRef(code, cid), a).catch(() => { });
// ---- anonymous play counters (no personal data, just tallies) ----
const statsDb = () => getApps().length ? getDatabase(getApps()[0]) : getDatabase(initializeApp(firebaseConfig));
const bumpStat = (patch) => {
  if (!fbReady()) return;
  try { fbUpdate(fbRef(statsDb(), "iplstats"), Object.fromEntries(Object.entries(patch).map(([k, v]) => [k, fbIncrement(v)]))).catch(() => { }); } catch { }
};
const readStats = async () => {
  if (!fbReady()) return null;
  try { const s = await fbGet(fbRef(statsDb(), "iplstats")); return s.val(); } catch { return null; }
};
/* ============ UI ============ */

const CSS = `
:root{--hall:#101828;--panel:#182234;--panel2:#1f2c42;--line:#2b3a55;--ink:#f2ead8;--dim:#9aa7bd;--brass:#d9a441;--brassHi:#f0c569;--red:#d94f41;--green:#59c98a;}
*{box-sizing:border-box;margin:0;padding:0}
.hall{min-height:100vh;background:radial-gradient(1200px 600px at 50% -10%, #1b2942 0%, var(--hall) 55%);color:var(--ink);font-family:ui-sans-serif,system-ui,-apple-system,'Segoe UI',sans-serif;padding:16px;}
.serif{font-family:Georgia,'Times New Roman',serif}
.mono{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-variant-numeric:tabular-nums}
.wrap{max-width:1060px;margin:0 auto}
.card{background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:16px}
.btn{background:var(--brass);color:#231a08;border:none;border-radius:10px;padding:12px 20px;font-weight:800;font-size:15px;cursor:pointer;letter-spacing:.3px}
.btn:disabled{background:#4a5468;color:#8b93a5;cursor:not-allowed}
.btn.ghost{background:transparent;color:var(--brass);border:1px solid var(--brass)}
.btn.red{background:var(--red);color:#fff}
.chip{display:inline-block;padding:3px 10px;border-radius:999px;font-size:11.5px;font-weight:700;letter-spacing:.6px;text-transform:uppercase}
.input{background:var(--panel2);border:1px solid var(--line);color:var(--ink);border-radius:8px;padding:10px 12px;font-size:15px;width:100%}
.eyebrow{font-size:11px;letter-spacing:2.2px;text-transform:uppercase;color:var(--brass);font-weight:700}
@keyframes stamp{0%{transform:rotate(-18deg) scale(2.6);opacity:0}60%{transform:rotate(-12deg) scale(1);opacity:1}75%{transform:rotate(-12deg) scale(1.12)}100%{transform:rotate(-12deg) scale(1)}}
@keyframes pop{0%{transform:scale(.94);opacity:.4}100%{transform:scale(1);opacity:1}}
.stamp{animation:stamp .45s cubic-bezier(.2,1.6,.4,1) both}
.pop{animation:pop .25s ease-out both}
.attr{display:grid;grid-template-columns:86px 1fr 30px;gap:8px;align-items:center;font-size:12.5px;color:var(--dim);margin-top:6px}
.track{height:7px;background:#0c1322;border-radius:99px;overflow:hidden}
.fill{height:100%;border-radius:99px}
.grid2{display:grid;grid-template-columns:1fr 1fr;gap:14px}
@media(max-width:760px){.grid2{grid-template-columns:1fr}}
.trow{display:flex;align-items:center;gap:8px;padding:7px 10px;border-radius:9px;background:var(--panel2);border:1px solid var(--line)}
table.lg{width:100%;border-collapse:collapse;font-size:13.5px}
table.lg th{color:var(--dim);text-align:left;font-weight:600;padding:7px 8px;border-bottom:1px solid var(--line);font-size:11.5px;letter-spacing:1px;text-transform:uppercase}
table.lg td{padding:7px 8px;border-bottom:1px solid #202c44}
.seg{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.seg button{background:var(--panel2);border:1px solid var(--line);color:var(--ink);border-radius:10px;padding:10px 12px;text-align:left;cursor:pointer;display:flex;flex-direction:column;gap:3px}
.seg button b{font-size:14px}
.seg button span{font-size:11.5px;color:var(--dim)}
.seg button.on{border-color:var(--brass);box-shadow:0 0 0 1px var(--brass);background:#2a2a24}
.seg button.on b{color:var(--brassHi)}
@media(prefers-reduced-motion:reduce){.stamp,.pop{animation:none}}
`;

function Attr({ label, v, color }) {
  return <div className="attr"><span>{label}</span><div className="track"><div className="fill" style={{ width: `${v}%`, background: color || "var(--brass)" }} /></div><span className="mono" style={{ color: "var(--ink)", textAlign: "right" }}>{v}</span></div>;
}

function PlayerAttrs({ p, compact }) {
  const showBat = p.role !== "F" && p.role !== "S" || p.batT20 > 55;
  const showBowl = p.role === "F" || p.role === "S" || p.role === "A" || p.bowlT20 > 55;
  return (
    <div>
      {(p.role === "B" || p.role === "W" || p.role === "A" || showBat) && <>
        <div className="eyebrow" style={{ marginTop: 10 }}>Batting</div>
        <Attr label="Skill" v={p.bs} /><Attr label="Power" v={p.bp} color="#e08a4f" /><Attr label="Consistency" v={p.bc} color="#8fb4e8" />
      </>}
      {showBowl && p.role !== "B" && p.role !== "W" && <>
        <div className="eyebrow" style={{ marginTop: 10 }}>Bowling</div>
        <Attr label="Wicket threat" v={p.ws} /><Attr label="Variation" v={p.wv} color="#e08a4f" /><Attr label="Control" v={p.wc} color="#8fb4e8" />
      </>}
      {p.role === "W" && <>
        <div className="eyebrow" style={{ marginTop: 10 }}>Glovework</div>
        <Attr label="Keeping" v={p.kp} color="#59c98a" />
      </>}
      {p.role === "B" && p.bowlT20 > 55 && !compact && <>
        <div className="eyebrow" style={{ marginTop: 10 }}>Part-time bowling</div>
        <Attr label="Wicket threat" v={p.ws} />
      </>}
    </div>
  );
}

const ROLE_CHIP_BG = { B: "#3a5a8f", F: "#8f3a3a", S: "#6a4b8f", W: "#2f7a5a", A: "#8f6b2f" };

function App() {
  const players = useMemo(() => expand(PLAYER_DATA), []);
  const [screen, setScreen] = useState("home");
  const [role, setRole] = useState(null); // {mode:'solo'|'host'|'guest', clientId, code, myTeam}
  const stRef = useRef(null);
  const [, setV] = useState(0);
  const rngRef = useRef(mulberry32(Date.now() & 0xffffff));
  const seasonRef = useRef(null);
  const lastWritten = useRef(-1);
  const actionsCache = useRef({});
  const clientId = useMemo(() => {
    try {
      let id = localStorage.getItem("hammer_ipl_cid");
      if (!id) { id = "c" + Math.random().toString(36).slice(2, 10); localStorage.setItem("hammer_ipl_cid", id); }
      return id;
    } catch { return "c" + Math.random().toString(36).slice(2, 10); }
  }, []);
  const bump = useCallback(() => setV(x => x + 1), []);

  // ---- host: live subscription to guest actions ----
  useEffect(() => {
    if (!role || role.mode !== "host") return;
    const unsub = onValue(actionsRef(role.code), snap => { actionsCache.current = snap.val() || {}; });
    return () => { unsub(); actionsCache.current = {}; };
  }, [role]);

  // ---- engine loop (solo + host) ----
  useEffect(() => {
    if (!role || role.mode === "guest") return;
    const iv = setInterval(() => {
      const st = stRef.current;
      if (!st) return;
      const before = st.v;
      if (st.phase === "auction") tick(st, players, rngRef.current);
      if (role.mode === "host" && st.phase !== "lobby") {
        // process guest actions from the live cache
        const acts = actionsCache.current;
        for (const cid of Object.keys(acts)) {
          const a = acts[cid];
          delete acts[cid];
          fbRemove(actionRef(role.code, cid)).catch(() => { });
          if (!a) continue;
          if (a.type === "bid") {
            const ti = st.teams.findIndex(t => t.clientId === a.clientId);
            if (ti >= 0) humanBid(st, ti, players);
          } else if (a.type === "pass") {
            const ti = st.teams.findIndex(t => t.clientId === a.clientId);
            if (ti >= 0) humanPass(st, ti);
          } else if (a.type === "auto") {
            const ti = st.teams.findIndex(t => t.clientId === a.clientId);
            if (ti >= 0) setAuto(st, ti, a.on);
          } else if (a.type === "passSet") {
            const ti = st.teams.findIndex(t => t.clientId === a.clientId);
            if (ti >= 0) humanPassSet(st, ti);
          } else if (a.type === "rejoinSet") {
            const ti = st.teams.findIndex(t => t.clientId === a.clientId);
            if (ti >= 0) humanRejoinSet(st, ti);
          }
        }
        if (st.v !== lastWritten.current) { lastWritten.current = st.v; writeState(role.code, st); }
      }
      if (st.v !== before || st.phase !== "auction") bump();
      bump();
    }, 380);
    return () => clearInterval(iv);
  }, [role, players, bump]);

  // ---- guest: live subscription to room state (plus a light re-render pulse for the countdown) ----
  useEffect(() => {
    if (!role || role.mode !== "guest") return;
    const unsub = onValue(roomRef(role.code), snap => {
      const s = parseState(snap.val());
      if (s && (!stRef.current || s.v >= stRef.current.v || s.phase !== stRef.current.phase)) { stRef.current = s; bump(); }
    });
    const pulse = setInterval(bump, 400);
    return () => { unsub(); clearInterval(pulse); };
  }, [role, bump]);

  const st = stRef.current;
  const myTeamIdx = st?.teams ? st.teams.findIndex(t => t.clientId === clientId) : -1;

  const startSolo = (name, cpus, squadSize) => {
    const seats = [{ name, human: true, clientId }];
    for (let i = 0; i < cpus; i++) seats.push({ name: `${TEAM_NAME_POOL[(i + 3) % 10]} XI`, human: false });
    stRef.current = newAuction({ seats, seed: (Date.now() & 0x7fffffff), code: null, squadSize });
    bumpStat({ games: 1, solo: 1 });
    setRole({ mode: "solo" });
    setScreen("game");
  };

  // skip the auction entirely: AI builds every squad (including yours) and you land on the squads screen
  const startSoloSkip = (name, cpus, squadSize) => {
    const seats = [{ name, human: true, clientId }];
    for (let i = 0; i < cpus; i++) seats.push({ name: `${TEAM_NAME_POOL[(i + 3) % 10]} XI`, human: false });
    const a = newAuction({ seats, seed: (Date.now() & 0x7fffffff), code: null, squadSize });
    a.teams[0].auto = true;
    fastForward(a, players, rngRef.current);
    stRef.current = a;
    bumpStat({ games: 1, solo: 1, auctionsSkipped: 1 });
    setRole({ mode: "solo" });
    setScreen("game");
  };

  // back to the start screen for a brand-new auction
  const resetGame = () => {
    stRef.current = null;
    seasonRef.current = null;
    lastWritten.current = -1;
    actionsCache.current = {};
    setRole(null);
    setScreen("home");
  };

  const hostRoom = async (name, humans, cpus, squadSize) => {
    const code = Array.from({ length: 4 }, () => "ABCDEFGHJKMNPQRSTUVWXYZ"[Math.floor(Math.random() * 23)]).join("");
    const lobby = { phase: "lobby", v: 0, humans, cpus, squadSize, seats: [{ name, human: true, clientId }], hostId: clientId };
    await writeState(code, lobby);
    stRef.current = lobby;
    setRole({ mode: "host", code });
    setScreen("game");
  };

  const joinRoom = async (code, name) => {
    code = code.toUpperCase().trim();
    const room = await readState(code);
    if (!room) return "No room with that code. Check with your host.";
    await sendAction(code, clientId, { type: "join", name, clientId, ts: Date.now() });
    setRole({ mode: "guest", code });
    setScreen("game");
    return null;
  };

  // host lobby: absorb joins
  useEffect(() => {
    if (!role || role.mode !== "host") return;
    const st0 = stRef.current;
    if (!st0 || st0.phase !== "lobby") return;
    const iv = setInterval(() => {
      const s = stRef.current;
      if (!s || s.phase !== "lobby") return;
      const acts = actionsCache.current;
      let changed = false;
      for (const cid of Object.keys(acts)) {
        const a = acts[cid];
        delete acts[cid];
        fbRemove(actionRef(role.code, cid)).catch(() => { });
        if (a?.type === "join") {
          const existing = s.seats.find(x => x.name.toLowerCase() === a.name.toLowerCase());
          if (existing) { existing.clientId = a.clientId; changed = true; }
          else if (s.seats.filter(x => x.human).length < s.humans) { s.seats.push({ name: a.name, human: true, clientId: a.clientId }); changed = true; }
        }
      }
      if (changed) { s.v++; writeState(role.code, s); bump(); }
    }, 700);
    return () => clearInterval(iv);
  }, [role, st?.phase, bump]);

  const hostStart = async () => {
    const s = stRef.current;
    const seats = [...s.seats];
    while (seats.filter(x => x.human).length < s.humans) seats.push({ name: `Guest ${seats.length}`, human: true, clientId: null }); // unfilled human seats become CPUs below
    const finalSeats = seats.map(x => x.clientId || !x.human ? x : { ...x, human: false, name: x.name + " (CPU)" });
    for (let i = 0; i < s.cpus; i++) finalSeats.push({ name: `${TEAM_NAME_POOL[(i + 3) % 10]} XI`, human: false });
    const a = newAuction({ seats: finalSeats.slice(0, 10), seed: (Date.now() & 0x7fffffff), code: role.code, squadSize: s.squadSize });
    stRef.current = a; lastWritten.current = -1;
    bumpStat({ games: 1, multiplayer: 1 });
    writeState(role.code, a);
    bump();
  };

  const doBid = async () => {
    if (myTeamIdx < 0 || !st) return;
    if (role.mode === "guest") { sendAction(role.code, clientId, { type: "bid", clientId, ts: Date.now() }); }
    else { if (humanBid(st, myTeamIdx, players)) bump(); }
  };

  const doPass = async () => {
    if (myTeamIdx < 0 || !st) return;
    if (role.mode === "guest") { sendAction(role.code, clientId, { type: "pass", clientId, ts: Date.now() }); }
    else { if (humanPass(st, myTeamIdx)) bump(); }
  };

  const doPassSet = async () => {
    if (myTeamIdx < 0 || !st) return;
    if (role.mode === "guest") { await sendAction(role.code, clientId, { type: "passSet", clientId, ts: Date.now() }); }
    else { if (humanPassSet(st, myTeamIdx)) bump(); }
  };

  const doRejoinSet = async () => {
    if (myTeamIdx < 0 || !st) return;
    if (role.mode === "guest") { await sendAction(role.code, clientId, { type: "rejoinSet", clientId, ts: Date.now() }); }
    else { humanRejoinSet(st, myTeamIdx); bump(); }
  };

  const doAuto = async (on) => {
    if (myTeamIdx < 0 || !st) return;
    if (role.mode === "guest") { sendAction(role.code, clientId, { type: "auto", on, clientId, ts: Date.now() }); }
    else { setAuto(st, myTeamIdx, on); bump(); }
  };

  const doPause = (on) => {
    if (!st || role.mode === "guest") return;
    setPaused(st, on); bump();
  };

  const startSeason = async () => {
    st.phase = "season"; st.v++;
    bumpStat({ seasons: 1 });
    if (role.mode === "host") writeState(role.code, st);
    bump();
  };

  const autoFinish = () => {
    if (role.mode === "guest" || !st) return;
    if (myTeamIdx >= 0) setAuto(st, myTeamIdx, true);
    fastForward(stRef.current, players, rngRef.current);
    bump(); // host loop syncs on v change
  };

  const backToSquads = async () => {
    if (role.mode === "guest" || !st) return;
    st.phase = "squads"; st.v++;
    if (role.mode === "host") writeState(role.code, st);
    bump();
  };

  const replaySeason = async () => {
    if (role.mode === "guest" || !st) return;
    st.seed = (Math.random() * 0x7fffffff) | 0;
    st.phase = "season"; st.v++;
    bumpStat({ seasons: 1, replays: 1 });
    if (role.mode === "host") writeState(role.code, st);
    bump();
  };

  if (st && st.phase === "season" && (!seasonRef.current || seasonRef.current.seed !== st.seed)) {
    seasonRef.current = { seed: st.seed, data: runSeason(st.teams, players, st.seed) };
  }
  const season = st?.phase === "season" ? seasonRef.current.data : null;

  return (
    <div className="hall">
      <style>{CSS}</style>
      <div className="wrap">
        {screen === "home" && <Home onSolo={startSolo} onSoloSkip={startSoloSkip} onHost={hostRoom} onJoin={joinRoom} onDb={() => setScreen("db")} onFaq={() => setScreen("faq")} />}
        {screen === "faq" && <Faq onClose={() => setScreen("home")} />}
        {screen === "db" && <Database players={players} onClose={() => setScreen("home")} />}
        {screen === "game" && st?.phase === "lobby" && <Lobby st={st} role={role} onStart={hostStart} />}
        {screen === "game" && st?.phase === "auction" && <AuctionRoom st={st} players={players} myTeamIdx={myTeamIdx} onBid={doBid} onPass={doPass} onPassSet={doPassSet} onRejoinSet={doRejoinSet} onAuto={doAuto} onPause={doPause} onAutoFinish={autoFinish} isHost={role.mode !== "guest"} onFF={() => { fastForward(stRef.current, players, rngRef.current); bump(); }} />}
        {screen === "game" && st?.phase === "squads" && <Squads st={st} players={players} onSeason={startSeason} canStart={role.mode !== "guest"} />}
        {screen === "game" && st?.phase === "season" && season && <Season st={st} players={players} season={season} canControl={role.mode !== "guest"} onBack={backToSquads} onReplay={replaySeason} onNew={resetGame} />}
        {screen === "game" && !st && <div className="card" style={{ textAlign: "center", marginTop: 60 }}>Joining room…</div>}
      </div>
    </div>
  );
}

/* ---- HOME ---- */
function Home({ onSolo, onSoloSkip, onHost, onJoin, onDb, onFaq }) {
  const [name, setName] = useState("");
  const [humans, setHumans] = useState(1);
  const [cpus, setCpus] = useState(5);
  const [squadSize, setSquadSize] = useState(11);
  const [jcode, setJcode] = useState("");
  const [jname, setJname] = useState("");
  const [err, setErr] = useState(null);
  const [storageOk] = useState(() => fbReady());
  const [gStats, setGStats] = useState(null);
  useEffect(() => { readStats().then(setGStats); }, []);
  const total = humans + cpus;
  const valid = name.trim() && total >= 2 && total <= 10 && humans >= 1 && humans <= 10 && cpus >= 0 && cpus <= 9;
  return (
    <div style={{ maxWidth: 640, margin: "0 auto", paddingTop: 28 }}>
      <div style={{ textAlign: "center", marginBottom: 26 }}>
        <div className="eyebrow">IPL 2008–2026 · {PLAYER_DATA.length} players · 30 sets</div>
        <h1 className="serif" style={{ fontSize: 46, letterSpacing: "-1px", margin: "6px 0 0" }}>THE HAMMER</h1>
        <div className="serif" style={{ fontSize: 17, letterSpacing: 5, color: "var(--brassHi)", marginBottom: 6 }}>IPL EDITION</div>
        <div style={{ color: "var(--dim)", fontSize: 15 }}>Every great of the Indian Premier League in one auction — then the season plays out.</div>
      </div>
      <div className="card" style={{ marginBottom: 14 }}>
        <div className="eyebrow" style={{ marginBottom: 10 }}>New auction</div>
        <input className="input" placeholder="Your franchise name" value={name} onChange={e => setName(e.target.value)} maxLength={20} />
        <div style={{ fontSize: 12.5, color: "var(--dim)", margin: "12px 0 6px" }}>Squad format</div>
        <div className="seg">
          {[11, 25].map(n => (
            <button key={n} className={squadSize === n ? "on" : ""} onClick={() => setSquadSize(n)}>
              <b>{MODES[n].label} · {n}</b>
              <span>{MODES[n].blurb} · ₹{MODES[n].purse} Cr</span>
            </button>
          ))}
        </div>
        <div className="grid2" style={{ marginTop: 12 }}>
          <div>
            <div style={{ fontSize: 12.5, color: "var(--dim)", marginBottom: 6 }}>Human owners: <b style={{ color: "var(--ink)" }}>{humans}</b></div>
            <input type="range" min={1} max={10} value={humans} onChange={e => { const h = +e.target.value; setHumans(h); setCpus(c => Math.min(c, 10 - h > 9 ? 9 : 10 - h)); }} style={{ width: "100%" }} />
          </div>
          <div>
            <div style={{ fontSize: 12.5, color: "var(--dim)", marginBottom: 6 }}>CPU franchises: <b style={{ color: "var(--ink)" }}>{cpus}</b></div>
            <input type="range" min={0} max={9} value={cpus} onChange={e => setCpus(Math.min(+e.target.value, 10 - humans))} style={{ width: "100%" }} />
          </div>
        </div>
        <div style={{ fontSize: 12.5, color: total >= 2 && total <= 10 ? "var(--dim)" : "var(--red)", margin: "8px 0 12px" }}>
          {total} franchises · ₹{MODES[squadSize].purse} Cr purse each · {squadSize}-player squads{squadSize > XI_SIZE ? ` · ${total * squadSize} of ${PLAYER_DATA.length} players get bought` : ""}{total < 2 ? " — need at least 2 franchises" : total > 10 ? " — max 10 franchises" : ""}
        </div>
        {humans === 1
          ? <>
            <button className="btn" style={{ width: "100%" }} disabled={!valid} onClick={() => onSolo(name.trim(), cpus, squadSize)}>Enter the auction hall</button>
            <button className="btn ghost" style={{ width: "100%", marginTop: 8, fontSize: 13 }} disabled={!valid} onClick={() => onSoloSkip(name.trim(), cpus, squadSize)} title="No bidding — the AI builds every squad instantly and you go straight to the season">
              ⏭ Skip the auction — straight to squads &amp; season
            </button>
          </>
          : <button className="btn" style={{ width: "100%" }} disabled={!valid || storageOk === false} onClick={() => onHost(name.trim(), humans, cpus, squadSize)}>Create room &amp; get 4-letter code</button>}
        {humans > 1 && storageOk !== false && <div style={{ fontSize: 12, color: "var(--dim)", marginTop: 8 }}>
          Send friends this site's URL — they enter your 4-letter code under "Join a friend's auction". Bids sync live.
        </div>}
        {humans > 1 && storageOk === false && <div style={{ fontSize: 12.5, color: "var(--red)", marginTop: 8 }}>
          Online rooms need Firebase — paste your config into src/firebase.js (see README). Solo vs CPUs works without it.
        </div>}
      </div>
      <div className="card" style={{ marginBottom: 14 }}>
        <div className="eyebrow" style={{ marginBottom: 10 }}>Join a friend's auction</div>
        <div className="grid2">
          <input className="input mono" placeholder="ROOM CODE" value={jcode} onChange={e => setJcode(e.target.value.toUpperCase())} maxLength={4} />
          <input className="input" placeholder="Your franchise name" value={jname} onChange={e => setJname(e.target.value)} maxLength={20} />
        </div>
        {err && <div style={{ color: "var(--red)", fontSize: 13, marginTop: 8 }}>{err}</div>}
        {storageOk === false && <div style={{ color: "var(--dim)", fontSize: 12, marginTop: 8 }}>Joining needs Firebase — paste your config into src/firebase.js (see README).</div>}
        <button className="btn ghost" style={{ width: "100%", marginTop: 12 }} disabled={jcode.length !== 4 || !jname.trim() || storageOk === false} onClick={async () => setErr(await onJoin(jcode, jname.trim()))}>Join room</button>
      </div>
      <div style={{ display: "flex", gap: 10 }}>
        <button className="btn ghost" style={{ flex: 1 }} onClick={onDb}>Player database</button>
        <button className="btn ghost" style={{ flex: 1 }} onClick={onFaq}>How to play</button>
      </div>
      {gStats && gStats.games > 0 && (
        <div style={{ textAlign: "center", color: "var(--dim)", fontSize: 12, marginTop: 14 }}>
          🔨 {gStats.games.toLocaleString()} auction{gStats.games === 1 ? "" : "s"} hammered · {(gStats.seasons || 0).toLocaleString()} season{(gStats.seasons || 0) === 1 ? "" : "s"} simulated
        </div>
      )}
    </div>
  );
}

/* ---- LOBBY ---- */
function Lobby({ st, role, onStart }) {
  const filled = st.seats.filter(s => s.human).length;
  const isHost = role.mode === "host";
  return (
    <div style={{ maxWidth: 560, margin: "40px auto 0" }}>
      <div className="card" style={{ textAlign: "center" }}>
        <div className="eyebrow">Room code — share with your co-owners</div>
        <div className="mono" style={{ fontSize: 58, letterSpacing: 14, color: "var(--brassHi)", margin: "6px 0 2px" }}>{role.code}</div>
        <div style={{ color: "var(--dim)", fontSize: 13, marginBottom: 6 }}>They open this site and enter the code under "Join a friend's auction".</div>
        <div style={{ fontSize: 13, marginBottom: 18 }}><span className="chip" style={{ background: "var(--panel2)", color: "var(--brassHi)", border: "1px solid var(--line)" }}>{MODES[sqOf(st)].label} · {sqOf(st)} players · ₹{MODES[sqOf(st)].purse} Cr</span></div>
        <div style={{ display: "grid", gap: 8, textAlign: "left" }}>
          {Array.from({ length: st.humans }).map((_, i) => {
            const s = st.seats[i];
            return <div key={i} className="trow">
              <span style={{ width: 10, height: 10, borderRadius: 99, background: s ? "var(--green)" : "#3a465e" }} />
              <span style={{ flex: 1 }}>{s ? s.name : "Waiting for owner…"}</span>
              {i === 0 && <span className="chip" style={{ background: "#3a5a8f", color: "#dce8ff" }}>Host</span>}
            </div>;
          })}
          {st.cpus > 0 && <div style={{ color: "var(--dim)", fontSize: 13, paddingLeft: 4 }}>+ {st.cpus} CPU franchise{st.cpus > 1 ? "s" : ""}</div>}
        </div>
        {isHost && <button className="btn" style={{ width: "100%", marginTop: 18 }} onClick={onStart}>
          {filled < st.humans ? `Start anyway (${st.humans - filled} empty seat${st.humans - filled > 1 ? "s" : ""} become CPUs)` : "Start the auction"}
        </button>}
        {!isHost && <div style={{ color: "var(--dim)", marginTop: 16, fontSize: 14 }}>Waiting for the host to bang the gavel…</div>}
      </div>
    </div>
  );
}
/* ---- AUCTION ROOM ---- */
function Countdown({ deadline, sub, paused, pausedAt }) {
  const left = Math.max(0, deadline - (paused ? pausedAt : Date.now()));
  const pct = Math.min(100, (left / 12000) * 100);
  return (
    <div style={{ marginTop: 10 }}>
      <div className="track" style={{ height: 9 }}>
        <div className="fill" style={{ width: `${sub === "live" ? pct : 0}%`, background: left < 3000 ? "var(--red)" : "var(--brass)", transition: "width .3s linear" }} />
      </div>
      <div className="mono" style={{ fontSize: 12, color: left < 3000 ? "var(--red)" : "var(--dim)", marginTop: 4, textAlign: "right" }}>
        {sub === "live" ? `${(left / 1000).toFixed(1)}s` : "\u00a0"}
      </div>
    </div>
  );
}

function AuctionRoom({ st, players, myTeamIdx, onBid, onPass, onPassSet, onRejoinSet, onAuto, onPause, onAutoFinish, isHost, onFF }) {
  const [showPool, setShowPool] = useState(false);
  const [viewTeam, setViewTeam] = useState(null);
  const pl = players[st.order[st.i]];
  const S = sqOf(st);
  const me = myTeamIdx >= 0 ? st.teams[myTeamIdx] : null;
  const next = st.bidder < 0 ? st.bid : Math.round((st.bid + bidStep(st.bid)) * 100) / 100;
  const leading = st.bidder === myTeamIdx;
  const meFull = me && me.squad.length >= S;
  const myMax = me ? maxBidFor(st, me) : 0;
  const reserveBinds = me && S > XI_SIZE && myMax < next && me.budget >= next;
  const passed = me && st.passes && st.passes.includes(myTeamIdx);
  const setPassed = me && st.setPasses && st.setPasses[myTeamIdx] === st.labels[st.i];
  let lotsLeftInSet = 0;
  for (let k = st.i; k < st.order.length && st.labels[k] === st.labels[st.i]; k++) lotsLeftInSet++;
  const onAutoPilot = me && me.auto;
  const canBid = me && st.sub === "live" && !st.paused && !leading && !meFull && !passed && !setPassed && !onAutoPilot && myMax >= next;
  const leaderTeam = st.bidder >= 0 ? st.teams[st.bidder] : null;
  const lotNo = st.i + 1;
  const humanTicking = st.teams.some(t => t.human && !t.auto && t.squad.length < S);
  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", flexWrap: "wrap", gap: 8, marginBottom: 12 }}>
        <div>
          <div className="eyebrow">{st.labels[st.i]}</div>
          <div style={{ color: "var(--dim)", fontSize: 12.5 }}>Lot {lotNo} of {st.order.length}</div>
        </div>
        <div style={{ display: "flex", gap: 8, alignItems: "baseline", flexWrap: "wrap" }}>
          {isHost && <button className={st.paused ? "btn" : "btn ghost"} style={{ padding: "5px 12px", fontSize: 12 }} onClick={() => onPause(!st.paused)}>{st.paused ? "▶ Resume" : "⏸ Pause"}</button>}
          {me && <button className="btn ghost" style={{ padding: "5px 12px", fontSize: 12 }} onClick={() => setViewTeam(myTeamIdx)}>My squad ({me.squad.length}/{S})</button>}
          <button className="btn ghost" style={{ padding: "5px 12px", fontSize: 12 }} onClick={() => setShowPool(true)}>Player pool</button>
          {me && <div className="mono" style={{ fontSize: 14, color: "var(--dim)" }}>
            Purse <b style={{ color: "var(--brassHi)" }}>{fmtCr(me.budget)}</b>{S > XI_SIZE && !meFull && <> · Max bid <b style={{ color: "var(--ink)" }}>{fmtCr(Math.max(0, myMax))}</b></>} · Squad <b style={{ color: "var(--ink)" }}>{me.squad.length}/{S}</b>
          </div>}
        </div>
      </div>
      {st.paused && <div className="card" style={{ textAlign: "center", padding: "10px", marginBottom: 12, border: "1px solid var(--brass)", color: "var(--brassHi)", fontWeight: 700, letterSpacing: 2 }}>
        AUCTION PAUSED{!isHost && " — waiting for the host"}
      </div>}
      {showPool && <PoolOverlay players={players} onClose={() => setShowPool(false)} />}
      {viewTeam != null && <TeamOverlay st={st} team={st.teams[viewTeam]} players={players} isMe={viewTeam === myTeamIdx} onClose={() => setViewTeam(null)} />}

      <div className="grid2">
        {/* player card */}
        <div className="card pop" key={pl.id}>
          <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
            <span className="chip" style={{ background: ROLE_CHIP_BG[pl.role], color: "#fff" }}>{pl.role === "A" ? `All-Rounder · ${pl.bowlType === "spin" ? "Spin" : "Pace"}` : ROLE_NAMES[pl.role]}</span>
            <span className="chip" style={{ background: "var(--panel2)", color: "var(--dim)", border: "1px solid var(--line)" }}>{pl.ctry} · {pl.team} · {pl.era}</span>
            {pl.batT20 >= 62 && pl.role !== "F" && pl.role !== "S" && <span className="chip" style={{ background: pl.canT && pl.canX ? "#6a3f7a" : pl.canT ? "#2f4f7a" : pl.canX ? "#7a3f2f" : "#4a5a30", color: "#fff" }}>{posLabel(pl)}</span>}
          </div>
          <h2 className="serif" style={{ fontSize: 34, letterSpacing: "-.5px", margin: "10px 0 2px" }}>{pl.name}</h2>
          <div style={{ color: "var(--dim)", fontSize: 13 }}>Base price {fmtCr(pl.base)} · Rated <b className="mono" style={{ color: "var(--brassHi)" }}>{Math.round(pl.ovr)}</b> against their IPL peers</div>
          <PlayerAttrs p={pl} />
        </div>

        {/* price board */}
        <div className="card" style={{ display: "flex", flexDirection: "column", position: "relative", overflow: "hidden" }}>
          <div className="eyebrow">Current bid</div>
          <div className="mono" style={{ fontSize: 52, color: "var(--brassHi)", lineHeight: 1.1, margin: "4px 0" }}>{fmtCr(st.bid)}</div>
          <div style={{ fontSize: 14, minHeight: 22 }}>
            {leaderTeam
              ? <span>with <b style={{ color: leaderTeam.color }}>{leaderTeam.name}</b>{st.bidder === myTeamIdx ? " (you)" : ""}</span>
              : <span style={{ color: "var(--dim)" }}>Opening at base — no bids yet</span>}
          </div>
          <Countdown deadline={st.deadline} sub={st.sub} paused={st.paused} pausedAt={st.pausedAt} />
          {st.sub === "live" && me && !meFull && !passed && !setPassed && !onAutoPilot && (
            <div style={{ marginTop: "auto" }}>
              {reserveBinds && !leading && <div style={{ color: "var(--red)", fontSize: 12, marginBottom: 6 }}>You must keep {fmtCr(reserveFor(st, me))} to fill your remaining {S - me.squad.length - 1} slots at base — max bid {fmtCr(Math.max(0, myMax))}.</div>}
              <div style={{ display: "flex", gap: 8 }}>
                <button className="btn" style={{ flex: 1, fontSize: 17, padding: "15px 20px" }} disabled={!canBid} onClick={onBid}>
                  {leading ? "You hold the bid" : `Bid ${fmtCr(next)}`}
                </button>
                <button className="btn ghost" style={{ padding: "15px 18px" }} disabled={leading || st.paused} onClick={onPass} title="Sit this one out — if nobody wants them, the lot resolves instantly">
                  Pass
                </button>
              </div>
              <button className="btn ghost" style={{ width: "100%", marginTop: 8, padding: "8px", fontSize: 12.5 }} disabled={st.paused} onClick={onPassSet} title="Sit out every remaining lot in this set — you can rejoin any time">
                Skip rest of set ({lotsLeftInSet} lot{lotsLeftInSet > 1 ? "s" : ""})
              </button>
              {(() => {
                const othersLive = st.teams.some(t => t.human && !t.auto && t.id !== myTeamIdx && t.squad.length < S);
                return (
                  <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
                    {isHost && !othersLive && (
                      <button className="btn ghost" style={{ flex: 1, padding: "8px", fontSize: 12.5 }} disabled={st.paused} onClick={onAutoFinish} title="The AI completes your squad and the whole auction resolves instantly — straight to the squads">
                        ⚡ Auto-fill &amp; end auction
                      </button>
                    )}
                    <button className="btn ghost" style={{ flex: 1, padding: "8px", fontSize: 12.5 }} disabled={st.paused} onClick={() => onAuto(true)} title="Hand your paddle to the AI but keep watching the lots go by">
                      Auto-fill (watch)
                    </button>
                  </div>
                );
              })()}
            </div>
          )}
          {st.sub === "live" && me && !meFull && onAutoPilot && (
            <div style={{ marginTop: "auto" }}>
              <div style={{ color: "var(--brassHi)", fontSize: 13.5, marginBottom: 8 }}>🤖 Auto-bidding for {me.name} — the AI holds your paddle.</div>
              <div style={{ display: "flex", gap: 8 }}>
                {isHost && !st.teams.some(t => t.human && !t.auto && t.squad.length < S) && (
                  <button className="btn ghost" style={{ flex: 1, padding: "10px" }} onClick={onAutoFinish}>⚡ End auction now</button>
                )}
                <button className="btn ghost" style={{ flex: 1, padding: "10px" }} onClick={() => onAuto(false)}>Take back control</button>
              </div>
            </div>
          )}
          {st.sub === "live" && me && !meFull && passed && !setPassed && !onAutoPilot && (
            <div style={{ color: "var(--dim)", marginTop: "auto", fontSize: 13.5 }}>You passed on this lot — the room settles it.</div>
          )}
          {st.sub === "live" && me && !meFull && setPassed && !onAutoPilot && (
            <div style={{ marginTop: "auto" }}>
              <div style={{ color: "var(--dim)", fontSize: 13.5, marginBottom: 8 }}>Sitting out {st.labels[st.i]} — {lotsLeftInSet} lot{lotsLeftInSet > 1 ? "s" : ""} remaining.</div>
              <button className="btn ghost" style={{ width: "100%", padding: "10px" }} onClick={onRejoinSet}>Rejoin the bidding</button>
            </div>
          )}
          {st.sub === "live" && meFull && humanTicking && <div style={{ color: "var(--dim)", marginTop: "auto", fontSize: 13 }}>Your squad is full — watching the room.</div>}
          {st.sub === "live" && meFull && !humanTicking && isHost && (
            <button className="btn ghost" style={{ width: "100%", marginTop: "auto" }} onClick={onFF}>Fast-forward to end of auction</button>
          )}
          {st.sub === "sold" && (
            <div className="stamp" style={{ position: "absolute", top: "38%", left: "50%", marginLeft: -110, width: 220, textAlign: "center", border: "4px solid var(--green)", color: "var(--green)", borderRadius: 10, padding: "10px 0", fontSize: 34, fontWeight: 900, letterSpacing: 6, background: "rgba(16,24,40,.88)" }}>SOLD</div>
          )}
          {st.sub === "unsold" && (
            <div className="stamp" style={{ position: "absolute", top: "38%", left: "50%", marginLeft: -110, width: 220, textAlign: "center", border: "4px solid var(--red)", color: "var(--red)", borderRadius: 10, padding: "10px 0", fontSize: 30, fontWeight: 900, letterSpacing: 4, background: "rgba(16,24,40,.88)" }}>UNSOLD</div>
          )}
        </div>
      </div>

      {/* teams strip */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(160px,1fr))", gap: 8, marginTop: 14 }}>
        {st.teams.map(t => (
          <div key={t.id} className="trow" style={{ cursor: "pointer", borderColor: st.bidder === t.id ? t.color : "var(--line)", boxShadow: st.bidder === t.id ? `0 0 0 1px ${t.color}` : "none" }} onClick={() => setViewTeam(t.id)} title="Tap to view this squad">
            <span style={{ width: 9, height: 9, borderRadius: 99, background: t.color, flexShrink: 0 }} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 13, fontWeight: 700, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{t.name}{t.id === myTeamIdx ? " ★" : ""}</div>
              <div className="mono" style={{ fontSize: 11.5, color: "var(--dim)" }}>{fmtCr(t.budget)} · {t.squad.length}/{S}</div>
            </div>
          </div>
        ))}
      </div>

      <UpNext st={st} players={players} />

      {/* recent results ticker */}
      {st.log.length > 0 && (
        <div className="card" style={{ marginTop: 14, padding: "10px 14px" }}>
          <div className="eyebrow" style={{ marginBottom: 6 }}>Hammer log</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 4, maxHeight: 132, overflowY: "auto" }}>
            {st.log.slice(0, 30).map((l, i) => {
              const p = players[l.pid];
              return <div key={i} style={{ fontSize: 13, display: "flex", gap: 6, alignItems: "baseline" }}>
                <span style={{ fontWeight: 600 }}>{p.name}</span>
                {l.team >= 0
                  ? <span style={{ color: "var(--dim)" }}>→ <b style={{ color: st.teams[l.team].color }}>{st.teams[l.team].name}</b> <span className="mono" style={{ color: "var(--brassHi)" }}>{fmtCr(l.price)}</span>{l.fill ? " (auto-fill)" : ""}</span>
                  : <span style={{ color: "var(--red)" }}>unsold</span>}
              </div>;
            })}
          </div>
        </div>
      )}
    </div>
  );
}

/* ---- SQUADS ---- */
function Squads({ st, players, onSeason, canStart }) {
  return (
    <div>
      <div style={{ textAlign: "center", margin: "10px 0 18px" }}>
        <div className="eyebrow">Auction complete</div>
        <h1 className="serif" style={{ fontSize: 34 }}>The Squads</h1>
      </div>
      {sqOf(st) > XI_SIZE && <div style={{ textAlign: "center", color: "var(--dim)", fontSize: 13, marginTop: -8, marginBottom: 14 }}>
        <span style={{ color: "var(--green)" }}>●</span> marks each franchise's best XI — the eleven who'll play every match. The rest sit on the bench.
      </div>}
      <div className="grid2">
        {st.teams.map(t => {
          const full = sqOf(st) > XI_SIZE;
          const xi = new Set(full ? playingXI(t.squad, players) : t.squad);
          const grouped = ROLE_ORDER.map(r => [r, t.squad.filter(pid => players[pid].role === r).sort((a, b) => (xi.has(b) - xi.has(a)) || players[b].ovr - players[a].ovr)]).filter(([, xs]) => xs.length);
          return (
            <div key={t.id} className="card">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
                <h3 className="serif" style={{ fontSize: 20, color: t.color }}>{t.name}</h3>
                <span className="mono" style={{ fontSize: 12.5, color: "var(--dim)" }}>spent {fmtCr(t.spent)}{full ? ` · ${t.squad.length} players` : ""}</span>
              </div>
              {grouped.map(([r, xs]) => (
                <div key={r} style={{ marginTop: 10 }}>
                  <div className="eyebrow" style={{ fontSize: 10 }}>{ROLE_NAMES[r]}s</div>
                  {xs.map(pid => (
                    <div key={pid} style={{ display: "flex", justifyContent: "space-between", fontSize: 13.5, padding: "3px 0", opacity: full && !xi.has(pid) ? 0.55 : 1 }}>
                      <span>{full && <span style={{ color: xi.has(pid) ? "var(--green)" : "transparent", fontSize: 10, marginRight: 5 }}>●</span>}{players[pid].name} <span style={{ color: "var(--dim)", fontSize: 11.5 }}>{players[pid].team}</span></span>
                      <span className="mono" style={{ color: "var(--brassHi)" }}>{fmtCr(t.prices[pid] ?? 0)}</span>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          );
        })}
      </div>
      <div style={{ textAlign: "center", margin: "20px 0 40px" }}>
        {canStart
          ? <button className="btn" style={{ fontSize: 17, padding: "15px 34px" }} onClick={onSeason}>Play the season</button>
          : <div style={{ color: "var(--dim)" }}>Waiting for the host to start the season…</div>}
      </div>
    </div>
  );
}

/* ---- SEASON ---- */
const xiRating = (t, players) => { const xi = playingXI(t.squad, players); return xi.reduce((s, id) => s + players[id].ovr, 0) / Math.max(1, xi.length); };
function MiniCard({ m, st }) {
  const t1 = st.teams[m.t1], t2 = st.teams[m.t2], w = st.teams[m.winner];
  const top1 = m.i1.card[0], top2 = m.i2.card[0];
  const bb1 = m.i1.fig[0], bb2 = m.i2.fig[0];
  const ov = inn => `${Math.floor(inn.balls / 6)}${inn.balls % 6 ? "." + inn.balls % 6 : ""}`;
  return (
    <div className="card" style={{ padding: 12 }}>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 14 }}>
        <span><b style={{ color: t1.color }}>{t1.name}</b> <span className="mono">{m.i1.runs}/{m.i1.wkts}</span> <span className="mono" style={{ color: "var(--dim)", fontSize: 11.5 }}>({ov(m.i1)})</span></span>
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 14, marginTop: 2 }}>
        <span><b style={{ color: t2.color }}>{t2.name}</b> <span className="mono">{m.i2.runs}/{m.i2.wkts}</span> <span className="mono" style={{ color: "var(--dim)", fontSize: 11.5 }}>({ov(m.i2)})</span></span>
      </div>
      <div style={{ fontSize: 12.5, color: "var(--dim)", marginTop: 6 }}><b style={{ color: w.color }}>{w.name}</b> won by {m.margin}</div>
      <div style={{ fontSize: 11.5, color: "var(--dim)", marginTop: 4 }}>
        {top1 && `${top1.name} ${top1.r}(${top1.b})`}{bb2 && ` · ${bb2.name} ${bb2.w}/${bb2.r}`}{top2 && ` · ${top2.name} ${top2.r}(${top2.b})`}{bb1 && ` · ${bb1.name} ${bb1.w}/${bb1.r}`}
      </div>
    </div>
  );
}

function Season({ st, players, season, canControl, onBack, onReplay, onNew }) {
  const [tab, setTab] = useState("table");
  const champ = st.teams[season.champion];
  const oc = season.orange ? players[season.orange.pid] : null;
  const pc = season.purple ? players[season.purple.pid] : null;
  return (
    <div style={{ paddingBottom: 40 }}>
      <div className="card" style={{ textAlign: "center", border: `1px solid ${champ.color}`, marginBottom: 16, background: `linear-gradient(180deg, ${champ.color}22, var(--panel))` }}>
        <div className="eyebrow">Champions</div>
        <h1 className="serif" style={{ fontSize: 40, color: champ.color, letterSpacing: "-1px" }}>{champ.name}</h1>
        <div style={{ color: "var(--dim)", fontSize: 13.5, marginTop: 4 }}>
          {oc && <>Orange Cap: <b style={{ color: "var(--brassHi)" }}>{oc.name}</b> ({season.orange.runs} runs)</>}
          {pc && <> · Purple Cap: <b style={{ color: "#c77dff" }}>{pc.name}</b> ({season.purple.wkts} wkts)</>}
        </div>
        {(() => {
          if (sqOf(st) > XI_SIZE) {
            const strong = st.teams.map(t => ({ t, r: xiRating(t, players) })).sort((a, b) => b.r - a.r)[0];
            return <div style={{ color: "var(--dim)", fontSize: 12.5, marginTop: 6 }}>
              Strongest XI on paper: <b style={{ color: strong.t.color }}>{strong.t.name}</b> — average rating {strong.r.toFixed(1)}
            </div>;
          }
          const fits = st.teams.map(t => ({ t, o: projectXI(playingXI(t.squad, players), players).slice(0, 9).filter(x => !x.ok).length })).sort((a, b) => a.o - b.o);
          const best = fits[0];
          return <div style={{ color: "var(--dim)", fontSize: 12.5, marginTop: 6 }}>
            Best-constructed XI: <b style={{ color: best.t.color }}>{best.t.name}</b> {best.o === 0 ? "— a perfect XI, every batter in position" : `— ${best.o} batter${best.o > 1 ? "s" : ""} out of position`}
          </div>;
        })()}
        <div style={{ display: "flex", gap: 8, justifyContent: "center", marginTop: 14, flexWrap: "wrap" }}>
          {canControl && <button className="btn ghost" style={{ padding: "8px 18px", fontSize: 13 }} onClick={onBack}>← Back to squads</button>}
          {canControl && <button className="btn" style={{ padding: "8px 18px", fontSize: 13 }} onClick={onReplay}>↻ Replay season (same squads)</button>}
          <button className="btn ghost" style={{ padding: "8px 18px", fontSize: 13 }} onClick={onNew} title="Back to the start screen for a fresh auction">🏠 New auction</button>
        </div>
      </div>
      <div style={{ display: "flex", gap: 8, marginBottom: 14 }}>
        {[["table", "Table"], ["matches", "League matches"], ["playoffs", st.teams.length <= 5 ? "Final" : "Playoffs"]].map(([k, lbl]) => (
          <button key={k} className={tab === k ? "btn" : "btn ghost"} style={{ padding: "8px 16px", fontSize: 13.5 }} onClick={() => setTab(k)}>{lbl}</button>
        ))}
      </div>
      {tab === "table" && (
        <div className="card" style={{ overflowX: "auto" }}>
          <table className="lg">
            <thead><tr><th>#</th><th>Franchise</th><th>P</th><th>W</th><th>L</th><th>Pts</th><th>NRR</th><th>{sqOf(st) > XI_SIZE ? "XI rating" : "XI fit"}</th></tr></thead>
            <tbody>
              {season.table.map((r, i) => {
                const t = st.teams[r.id];
                const qual = st.teams.length <= 5 ? i < 2 : i < 4;
                return <tr key={r.id} style={{ background: qual ? "#1d2a4022" : "none" }}>
                  <td className="mono">{i + 1}</td>
                  <td><b style={{ color: t.color }}>{t.name}</b>{qual && <span style={{ color: "var(--dim)", fontSize: 11 }}> · Q</span>}</td>
                  <td className="mono">{r.p}</td><td className="mono">{r.w}</td><td className="mono">{r.l}</td>
                  <td className="mono" style={{ color: "var(--brassHi)", fontWeight: 700 }}>{r.pts}</td>
                  <td className="mono" style={{ color: r.nrr >= 0 ? "var(--green)" : "var(--red)" }}>{r.nrr >= 0 ? "+" : ""}{r.nrr.toFixed(3)}</td>
                  <td className="mono" style={{ fontSize: 12 }}>{(() => { const o = projectXI(playingXI(t.squad, players), players).slice(0, 9).filter(x => !x.ok).length; if (sqOf(st) > XI_SIZE) return <span>{xiRating(t, players).toFixed(1)}{o > 0 && <span style={{ color: "var(--red)" }}> · {o} off-slot</span>}</span>; return o === 0 ? <span style={{ color: "var(--green)" }}>Perfect ✓</span> : <span style={{ color: o >= 3 ? "var(--red)" : "var(--dim)" }}>{o} off-slot</span>; })()}</td>
                </tr>;
              })}
            </tbody>
          </table>
        </div>
      )}
      {tab === "matches" && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(280px,1fr))", gap: 10 }}>
          {season.league.map((m, i) => <MiniCard key={i} m={m} st={st} />)}
        </div>
      )}
      {tab === "playoffs" && (
        <div style={{ display: "grid", gap: 12, maxWidth: 560, margin: "0 auto" }}>
          {season.playoffs.semis.map((m, i) => <div key={i}><div className="eyebrow" style={{ marginBottom: 6 }}>Semi-final {i + 1}</div><MiniCard m={m} st={st} /></div>)}
          <div><div className="eyebrow" style={{ marginBottom: 6 }}>Final</div><MiniCard m={season.playoffs.final} st={st} /></div>
        </div>
      )}
    </div>
  );
}

/* ---- PLAYER DATABASE ---- */
function Database({ players, onClose, embedded }) {
  const [roleF, setRoleF] = useState("ALL");
  const [q, setQ] = useState("");
  const [sort, setSort] = useState("ovr");
  const rows = useMemo(() => {
    let xs = players.slice();
    if (roleF !== "ALL") xs = xs.filter(p => p.role === roleF);
    const needle = q.trim().toLowerCase();
    if (needle) xs = xs.filter(p => p.name.toLowerCase().includes(needle) || p.ctry.toLowerCase().includes(needle) || p.team.toLowerCase().includes(needle) || p.era.includes(needle));
    const key = { ovr: p => p.ovr, bat: p => p.batT20, bowl: p => p.bowlT20, name: p => p.name };
    xs.sort(sort === "name" ? (a, b) => a.name.localeCompare(b.name) : (a, b) => key[sort](b) - key[sort](a));
    return xs;
  }, [players, roleF, q, sort]);
  return (
    <div style={embedded ? {} : { paddingBottom: 30 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 12 }}>
        <div>
          <div className="eyebrow">The pool</div>
          <h2 className="serif" style={{ fontSize: 26 }}>Player Database <span style={{ color: "var(--dim)", fontSize: 15, fontFamily: "inherit" }}>· {rows.length} shown</span></h2>
        </div>
        {onClose && <button className="btn ghost" style={{ padding: "8px 16px" }} onClick={onClose}>Close</button>}
      </div>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 10 }}>
        {["ALL", ...ROLE_ORDER].map(r => (
          <button key={r} className={roleF === r ? "btn" : "btn ghost"} style={{ padding: "5px 12px", fontSize: 12 }} onClick={() => setRoleF(r)}>
            {r === "ALL" ? "All" : ROLE_NAMES[r] + "s"}
          </button>
        ))}
      </div>
      <div className="grid2" style={{ marginBottom: 12 }}>
        <input className="input" placeholder="Search name, country, franchise, year…" value={q} onChange={e => setQ(e.target.value)} />
        <div style={{ display: "flex", gap: 6 }}>
          {[["ovr", "Rating"], ["bat", "Batting"], ["bowl", "Bowling"], ["name", "A–Z"]].map(([k, lbl]) => (
            <button key={k} className={sort === k ? "btn" : "btn ghost"} style={{ padding: "5px 10px", fontSize: 12, flex: 1 }} onClick={() => setSort(k)}>{lbl}</button>
          ))}
        </div>
      </div>
      <div className="card" style={{ padding: 0, overflow: "hidden" }}>
        <div style={{ overflowX: "auto", maxHeight: embedded ? "60vh" : "68vh", overflowY: "auto" }}>
          <table className="lg" style={{ minWidth: 620 }}>
            <thead style={{ position: "sticky", top: 0, background: "var(--panel)", zIndex: 1 }}>
              <tr><th>Player</th><th>Role</th><th>Pos</th><th>Bat</th><th>Bowl</th><th>Keep</th><th>OVR</th><th>Base</th></tr>
            </thead>
            <tbody>
              {rows.map(p => (
                <tr key={p.id}>
                  <td>
                    <div style={{ fontWeight: 700 }}>{p.name}</div>
                    <div style={{ color: "var(--dim)", fontSize: 11.5 }}>{p.ctry} · {p.team} · {p.era}</div>
                  </td>
                  <td><span className="chip" style={{ background: ROLE_CHIP_BG[p.role], color: "#fff", fontSize: 10 }}>{p.role === "A" ? `AR · ${p.bowlType === "spin" ? "Spin" : "Pace"}` : ROLE_NAMES[p.role]}</span></td>
                  <td className="mono">{p.batT20 >= 62 && p.role !== "F" && p.role !== "S" ? ((p.canT ? "T" : "") + (p.canM ? "M" : "") + (p.canX ? "X" : "") || "L") : "—"}</td>
                  <td className="mono">{Math.round(p.batT20)}</td>
                  <td className="mono">{p.role === "W" ? "—" : Math.round(p.bowlT20)}</td>
                  <td className="mono">{p.kp > 45 ? p.kp : "—"}</td>
                  <td className="mono" style={{ color: "var(--brassHi)", fontWeight: 700 }}>{Math.round(p.ovr)}</td>
                  <td className="mono" style={{ color: "var(--dim)" }}>{fmtCr(p.base)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <div style={{ color: "var(--dim)", fontSize: 12, marginTop: 10 }}>
        Bat / Bowl are T20-weighted composites of the underlying attributes. Ratings are IPL-only and peer-relative — each player is judged against the IPL seasons he actually played, so a 2008 strike rate is measured against 2008, not against 2026. Franchise shown is the one each player is most associated with.
      </div>
    </div>
  );
}

function PoolOverlay({ players, onClose }) {
  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(8,12,22,.82)", zIndex: 50, overflowY: "auto", padding: 16 }} onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="wrap" style={{ background: "var(--hall)", border: "1px solid var(--line)", borderRadius: 16, padding: 18, maxWidth: 860 }}>
        <Database players={players} onClose={onClose} embedded />
      </div>
    </div>
  );
}

/* ---- UP NEXT ---- */
function UpNext({ st, players }) {
  const [sel, setSel] = useState(0);
  const [open, setOpen] = useState(true);
  const groups = useMemo(() => {
    const gs = [];
    let cur = null;
    for (let k = st.i; k < st.order.length; k++) {
      const lbl = st.labels[k];
      if (!cur || cur.label !== lbl) { cur = { label: lbl, ids: [] }; gs.push(cur); }
      cur.ids.push(st.order[k]);
    }
    return gs;
  }, [st.i, st.order, st.labels]);
  if (!groups.length) return null;
  const s = Math.min(sel, groups.length - 1);
  const g = groups[s];
  return (
    <div className="card" style={{ marginTop: 14, padding: "12px 14px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", cursor: "pointer" }} onClick={() => setOpen(o => !o)}>
        <div className="eyebrow">Coming up · {groups.length} set{groups.length > 1 ? "s" : ""} left</div>
        <span style={{ color: "var(--dim)", fontSize: 12 }}>{open ? "▾ hide" : "▸ show"}</span>
      </div>
      {open && <>
        <div style={{ display: "flex", gap: 8, alignItems: "center", margin: "10px 0" }}>
          <button className="btn ghost" style={{ padding: "8px 14px", fontSize: 15, lineHeight: 1 }} disabled={s === 0} onClick={() => setSel(s - 1)}>‹</button>
          <select className="input" style={{ flex: 1, cursor: "pointer", appearance: "none", textAlign: "center", fontWeight: 700 }} value={s} onChange={e => setSel(+e.target.value)}>
            {groups.map((gr, i) => (
              <option key={i} value={i}>{gr.label.replace(" — ", " · ")}{i === 0 ? "  (live)" : ""} — {gr.ids.length} player{gr.ids.length > 1 ? "s" : ""}</option>
            ))}
          </select>
          <button className="btn ghost" style={{ padding: "8px 14px", fontSize: 15, lineHeight: 1 }} disabled={s >= groups.length - 1} onClick={() => setSel(s + 1)}>›</button>
        </div>
        <div style={{ textAlign: "center", color: "var(--dim)", fontSize: 11.5, marginBottom: 8 }}>Set {s + 1} of {groups.length} remaining</div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(230px,1fr))", gap: 4 }}>
          {g.ids.map((pid, j) => {
            const p = players[pid];
            const live = s === 0 && j === 0;
            return (
              <div key={pid} style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 6, fontSize: 13, padding: "4px 8px", borderRadius: 7, background: live ? "#2a3a5a" : "var(--panel2)", border: live ? "1px solid var(--brass)" : "1px solid transparent" }}>
                <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {live && <span style={{ color: "var(--brassHi)" }}>▸ </span>}{p.name}
                  <span style={{ color: "var(--dim)", fontSize: 10.5 }}> {p.team}</span>
                </span>
                <span className="mono" style={{ color: "var(--brassHi)", fontSize: 12, flexShrink: 0 }}>{Math.round(p.ovr)}</span>
              </div>
            );
          })}
        </div>
      </>}
    </div>
  );
}

/* ---- HOW TO PLAY ---- */
function Faq({ onClose }) {
  const S = ({ t, children }) => (
    <div className="card" style={{ marginBottom: 12 }}>
      <div className="eyebrow" style={{ marginBottom: 8 }}>{t}</div>
      <div style={{ fontSize: 14, lineHeight: 1.65, color: "var(--ink)" }}>{children}</div>
    </div>
  );
  return (
    <div style={{ maxWidth: 640, margin: "0 auto", paddingBottom: 40 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", margin: "10px 0 16px" }}>
        <h1 className="serif" style={{ fontSize: 30 }}>How to Play</h1>
        <button className="btn ghost" style={{ padding: "6px 16px" }} onClick={onClose}>Back</button>
      </div>
      <S t="The game in one line">
        Bid for a side built from {PLAYER_DATA.length} of the greatest players in IPL history — 2008 to 2026, Kohli to Sooryavanshi — then a full ball-by-ball T20 season decides who built it best.
      </S>
      <S t="Two formats">
        <b>Playing XI</b> — 11 players on a ₹90 Cr purse. Every player you buy walks out in every match, so every slot matters.<br /><br />
        <b>Full squad</b> — 25 players on ₹120 Cr, the real IPL purse. The game picks your <b>best XI</b> from the squad for every match (a keeper and at least five bowlers whenever your squad has them, with batters in positions they can play); the bench watches. Like the real auction, you must always keep enough purse to fill your remaining slots at base price (₹75 L each) — your <b>Max bid</b> shows what you can actually spend on the current lot. Tap any team to see its best XI and bench as the auction unfolds.
      </S>
      <S t="The auction">
        Players come up in sets of 10 — a <b>Marquee Set</b> of the two biggest names in each role opens the show, then sets cycle through Batters, Fast Bowlers, Spinners, Wicketkeepers and All-Rounders, best first. Base prices run ₹75 L to ₹2 Cr by pedigree. The clock gives ~8 seconds after each bid; when it runs out, the hammer falls.
      </S>
      <S t="Your tools at the table">
        <b>Bid</b> raises by the standard increment. <b>Pass</b> sits out one lot — if everyone passes, it resolves instantly. <b>Skip rest of set</b> sits out a whole set (rejoin any time). <b>Auto-fill</b> hands your paddle to the AI, which buys sensibly with your remaining purse — with an option to finish the whole auction instantly. Tap <b>any team</b> to inspect its squad, purse and projected XI; the <b>Player pool</b> button shows everyone in the auction.
      </S>
      <S t="Building a real T20 XI">
        A balanced XI wants roughly <b>3 batters, 2–3 quicks, 1–2 spinners, 1 keeper and 2–3 all-rounders</b> — six-plus bowling options covering every phase, and crucially <b>seven batting-capable players</b> (batters, keeper, and all-rounders who bat in the top seven — lower-order hitters like Bravo or Morris cover slots 8–9, not the top order). Batters carry <b>position eligibility</b>: some only open (Gayle, Jaiswal, Sooryavanshi), some cover several spots — AB de Villiers floats 1–7, Dhoni bats anywhere from 4 to 7. Your XI assigns slots automatically: 1–3 top order, 4–5 middle, 6–7 finishers, 8–9 lower order. A player assigned outside their eligibility performs <b>noticeably worse</b>, harshest at the death. Death-capable finishers are scarce: plan for them. In full-squad mode the selector fixes your batting order from whoever you've bought — so buying a spare finisher is how you insure the death overs.
      </S>
      <S t="How players are rated">
        Ratings cover <b>IPL performances only</b>, and they're peer-relative: each player is judged against the IPL seasons he actually played. Sehwag's 2008-era strike rate is measured against 2008, Abhishek Sharma's against 2024 — so legends from the early years aren't punished for playing before the 200-run totals arrived. The franchise tag is the team each player is most associated with.
      </S>
      <S t="The season">
        Every match is simulated ball by ball — powerplay aggression, death-over chaos, chase pressure, real net run rate. Double round-robin league; top two meet in the final (top four play semis in bigger games). Orange and Purple Caps go to the leading run-scorer and wicket-taker. You can replay the season with the same squads, or return to the squads screen.
      </S>
      <S t="Playing with friends">
        Set two or more human owners and you'll get a <b>4-letter room code</b>. Friends open this same site, enter the code, and bid live from their own devices. The host picks the format and the host's screen runs the room, so the host should keep their tab open. Empty seats become CPUs when the host starts.
      </S>
      <S t="Three tips before your first auction">
        The marquee names go for ₹20 Cr and up and rarely repay it on their own — the ₹6–12 band is where titles are built. Players who bat <i>and</i> bowl are the most valuable things in the game. And watch other teams' purses: when a franchise is broke and still needs a keeper, that's not their problem — it's your opportunity.
      </S>
    </div>
  );
}

/* ---- MID-AUCTION SQUAD VIEWER ---- */
function TeamOverlay({ st, team, players, isMe, onClose }) {
  const S = sqOf(st), full = S > XI_SIZE;
  const xiIds = full ? playingXI(team.squad, players) : team.squad;
  const xiSet = new Set(xiIds);
  const grouped = ROLE_ORDER.map(r => [r, team.squad.filter(pid => players[pid].role === r).sort((a, b) => (xiSet.has(b) - xiSet.has(a)) || players[b].ovr - players[a].ovr)]).filter(([, xs]) => xs.length);
  const counts = roleCount(team, players);
  const T = (full ? team.depth : team.targets) || TARGETS;
  const xi = projectXI(xiIds, players);
  const bench = team.squad.filter(pid => !xiSet.has(pid));
  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(8,12,22,.82)", zIndex: 50, overflowY: "auto", padding: 16 }} onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div style={{ maxWidth: 460, margin: "40px auto", background: "var(--hall)", border: `1px solid ${team.color}`, borderRadius: 16, padding: 18 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
          <h3 className="serif" style={{ fontSize: 22, color: team.color }}>{team.name}{isMe ? " ★" : ""}</h3>
          <button className="btn ghost" style={{ padding: "5px 14px", fontSize: 12 }} onClick={onClose}>Close</button>
        </div>
        <div className="mono" style={{ fontSize: 13, color: "var(--dim)", margin: "4px 0 12px" }}>
          Purse {fmtCr(team.budget)} · Spent {fmtCr(team.spent)} · {team.squad.length}/{S} players
          {full && team.squad.length < S && <> · max bid {fmtCr(Math.max(0, maxBidFor(st, team)))}</>}
        </div>
        {team.squad.length === 0 && <div style={{ color: "var(--dim)", fontSize: 14 }}>No players yet — the paddle awaits.</div>}
        {grouped.map(([r, xs]) => (
          <div key={r} style={{ marginTop: 10 }}>
            <div className="eyebrow" style={{ fontSize: 10 }}>{ROLE_NAMES[r]}s · {counts[r]}/{T[r]} target</div>
            {xs.map(pid => {
              const p = players[pid];
              const benched = full && team.squad.length > XI_SIZE && !xiSet.has(pid);
              return (
                <div key={pid} style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", fontSize: 13.5, padding: "4px 0", opacity: benched ? 0.55 : 1 }}>
                  <span style={{ minWidth: 0 }}>{p.name} <span style={{ color: "var(--dim)", fontSize: 11 }}>{p.team} · {Math.round(p.ovr)}{p.role === "A" ? ` · ${p.bowlType}` : ""}</span>
                    {p.batT20 >= 62 && p.role !== "F" && p.role !== "S" && <span style={{ color: "var(--brass)", fontSize: 10.5, marginLeft: 6 }}>{posLabel(p)}</span>}
                    {benched && <span style={{ color: "var(--dim)", fontSize: 10.5, marginLeft: 6 }}>bench</span>}
                  </span>
                  <span className="mono" style={{ color: "var(--brassHi)", flexShrink: 0 }}>{fmtCr(team.prices[pid] ?? 0)}</span>
                </div>
              );
            })}
          </div>
        ))}
        {team.squad.length >= 2 && (
          <div style={{ marginTop: 14, borderTop: "1px solid var(--line)", paddingTop: 10 }}>
            <div className="eyebrow" style={{ fontSize: 10 }}>{full && team.squad.length > XI_SIZE ? "Best XI · projected batting order" : "Projected batting order"}</div>
            {xi.map((x, i) => (
              <div key={x.p.id} style={{ display: "flex", gap: 8, alignItems: "baseline", fontSize: 13, padding: "2.5px 0" }}>
                <span className="mono" style={{ color: "var(--dim)", width: 18 }}>{i + 1}</span>
                <span style={{ flex: 1 }}>{x.p.name}</span>
                {x.slot !== "-" && <span className="chip" style={{ fontSize: 9, background: x.slot === "T" ? "#2f4f7a" : x.slot === "X" ? "#7a3f2f" : x.slot === "L" ? "#555f6e" : "#4a5a30", color: "#fff" }}>{POS_NAMES[x.slot]}</span>}
                {!x.ok && <span style={{ color: "var(--red)", fontSize: 11 }} title="Not their natural position — they'll underperform here">⚠ off-slot</span>}
              </div>
            ))}
            {(() => {
              const badFin = xi.some(x => x.slot === "X" && !x.ok);
              return badFin && team.squad.length >= 6 ? <div style={{ color: "var(--red)", fontSize: 11.5, marginTop: 4 }}>Finisher slot filled out of position — the death overs will suffer.</div> : null;
            })()}
            {full && bench.length > 0 && team.squad.length > XI_SIZE && <div style={{ color: "var(--dim)", fontSize: 11.5, marginTop: 6 }}>Bench ({bench.length}): {bench.map(pid => players[pid].name).join(", ")}</div>}
          </div>
        )}
        {(() => {
          const missing = ROLE_ORDER.filter(r => counts[r] < T[r]).map(r => `${T[r] - counts[r]} ${ROLE_NAMES[r].toLowerCase()}${T[r] - counts[r] > 1 ? "s" : ""}`);
          const fill = slotFillIds(xiIds, players);
          const batNeeds = [];
          if (3 - fill.T > 0) batNeeds.push(`${3 - fill.T} top-order bat${3 - fill.T > 1 ? "s" : ""}`);
          if (2 - fill.M > 0) batNeeds.push(`${2 - fill.M} middle-order bat${2 - fill.M > 1 ? "s" : ""}`);
          if (2 - fill.X > 0) batNeeds.push(`${2 - fill.X} finisher${2 - fill.X > 1 ? "s" : ""}`);
          if (!missing.length && !batNeeds.length || team.squad.length >= S) return null;
          return <div style={{ marginTop: 12, fontSize: 12, color: "var(--dim)", borderTop: "1px solid var(--line)", paddingTop: 8 }}>
            {missing.length > 0 && <>Roles still needed: {missing.join(", ")}<br /></>}
            {batNeeds.length > 0 && <span style={{ color: "var(--brass)" }}>Batting slots uncovered: {batNeeds.join(", ")} <span style={{ color: "var(--dim)" }}>(lower-order players don't cover slots 1–7)</span></span>}
          </div>;
        })()}
      </div>
    </div>
  );
}

export default App;
