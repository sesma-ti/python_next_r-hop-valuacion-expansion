library(httr)
library(jsonlite)
library(dplyr)
library(purrr)
library(zoo)
library(readr)

COUNTRY <- "AR"

INDICATORS <- c(
  "NY.GDP.PCAP.CD",
  "NY.GDP.PCAP.PP.CD",
  "NY.GDP.MKTP.CD",
  "NY.GDP.MKTP.KD.ZG",
  "NV.AGR.TOTL.ZS",
  "NV.IND.TOTL.ZS",
  "NV.SRV.TOTL.ZS",
  "NE.CON.PRVT.ZS",
  "NE.GDI.TOTL.ZS",
  "FP.CPI.TOTL.ZG",
  "IT.NET.USER.ZS",
  "IT.CEL.SETS.P2",
  "IT.NET.BBND.P2",
  "TX.VAL.TECH.MF.ZS",
  "TX.VAL.MRCH.CD.WT",
  "TM.VAL.MRCH.CD.WT",
  "IC.CUS.DURS.EX",
  "IC.CUS.DURS.IM",
  "SP.POP.TOTL",
  "SP.POP.URBN.ZS",
  "SL.UEM.TOTL.ZS",
  "PA.NUS.FCRF"
)

f <- fetch_country_indicators("AR", INDICATORS)
