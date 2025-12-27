import { Component, EventEmitter } from '@angular/core';
import { NgbActiveModal, NgbModal, NgbModalRef } from '@ng-bootstrap/ng-bootstrap';

@Component({
  selector: 'ocr-demo-progress-dialog-content',
  templateUrl: './ocr-demo-progress-dialog.html'
})
export class OcrDemoProgressDialogContent {

  private _dialogTitle: any;
  private _cancelButtonName: any;
  public dialogClosed: EventEmitter<any> = new EventEmitter();


  constructor(public activeModal: NgbActiveModal) {
  }


  /**
   OnInit event occurs.
  */
  ngOnInit() {
  }

  public progress(value: number, description: string, currentPage: number, pageCount: number) {
    let recognitionDescriptionElement: HTMLElement | null = document.getElementById("recognitionDescription");
    if (recognitionDescriptionElement != null) {
      recognitionDescriptionElement.innerText = description + " [" + currentPage + "/" + pageCount + "]";
    }

    let recognitionProgressElement: HTMLElement | null = document.getElementById("recognitionProgress");
    if (recognitionProgressElement != null) {
      recognitionProgressElement.style.width = value.toString() + "%";
    }
  }

  /**
   Closes the dialog.
  */
  public closeDialog() {
    this.dialogClosed.emit();
    this.activeModal.close();
  }

}


@Component({
  selector: 'ocr-demo-progress-dialog',
  templateUrl: './ocr-demo-progress-dialog.html'
})
export class OcrDemoProgressDialog {

  private _modalReference: NgbModalRef | null = null;
  public dialogClosed: EventEmitter<any> = new EventEmitter();
  public abortRecognition: any;


  constructor(private modalService: NgbModal) {
  }


  public open() {
    this._modalReference = this.modalService.open(OcrDemoProgressDialogContent);

    this._modalReference.componentInstance.dialogClosed.subscribe(() => {
      this.abortRecognition();
      this.dialogClosed.emit();
    });
  }

  public progress(value: number, description: string, currentPage: number, pageCount: number) {
    if (this._modalReference != null)
      this._modalReference.componentInstance.progress(value, description, currentPage, pageCount);
  }

  public hide() {
    if (this._modalReference != null)
      this._modalReference.componentInstance.closeDialog();
  }

  public closeDialog() {
    if (this._modalReference != null) {
      if (this._modalReference.componentInstance)
        this.hide();
    }
  }

}
