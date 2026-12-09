class FrameWork{

  public ejecutarRequest(metodo: string, url: string, listener:ResponseListener,data?:any) {
    let consulta = new XMLHttpRequest();

    
    consulta.onreadystatechange = () => {
      if (consulta.readyState == 4) {
        listener.handlerResponse(consulta.status, consulta.responseText);
      }
    };
    consulta.open(metodo, url, true);
    if (metodo == "POST") {
      consulta.setRequestHeader("Content-Type", "application/json");
      consulta.send(JSON.stringify(data));
    } else {
      consulta.send();  
    }
    
  }
}