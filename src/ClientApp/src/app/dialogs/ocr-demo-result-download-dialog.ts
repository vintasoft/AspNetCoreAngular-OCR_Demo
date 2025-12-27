import { Component, EventEmitter } from '@angular/core';
import { NgbActiveModal, NgbModal, NgbModalRef } from '@ng-bootstrap/ng-bootstrap';

@Component({
  selector: 'ocr-demo-result-download-dialog-content',
  templateUrl: './ocr-demo-result-download-dialog.html'
})
export class OcrResultDownloadDialogContent {

  private _dialogTitle: any;
  private _closeButtonName: any;
  public url: string = '';


  constructor(public activeModal: NgbActiveModal) {
  }


  /**
   OnInit event occurs.
  */
  ngOnInit() {
    let downloadResultOfRecognitionElement: HTMLAnchorElement = document.getElementById("downloadResultOfRecognition") as HTMLAnchorElement;
    downloadResultOfRecognitionElement.href = this.url;
  }

  /**
   "Close" button is clicked.
  */
  public closeButtonClicked() {
    this.activeModal.close();
  }

}


@Component({
  selector: 'ocr-demo-result-download-dialog',
  templateUrl: './ocr-demo-result-download-dialog.html'
})
export class OcrResultDownloadDialog {

  public url: string = '';
  private _modalReference: NgbModalRef | null = null;


  constructor(private modalService: NgbModal) {
  }


  public open() {
    this._modalReference = this.modalService.open(OcrResultDownloadDialogContent);
    this._modalReference.componentInstance.url = this.url;
  }

  public closeButtonClicked() {
    if (this._modalReference != null)
      this._modalReference.componentInstance.closeButtonClicked();
  }

  public close() {
    if (this._modalReference != null)
      this._modalReference.close();
  }

}
