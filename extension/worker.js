chrome.action.onClicked.addListener(async tab=>{
 if(!tab.id)return
 try{
 await chrome.scripting.executeScript({target:{tabId:tab.id},files:['panel.js']})
 await chrome.action.setBadgeText({tabId:tab.id,text:''})
 }catch{
 await chrome.action.setBadgeText({tabId:tab.id,text:'!'})
 await chrome.action.setTitle({tabId:tab.id,title:'无法检查此页面，请在普通网页重试'})
 }
})
