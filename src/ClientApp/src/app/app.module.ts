import { BrowserModule } from '@angular/platform-browser';
import { NgModule } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpClientModule } from '@angular/common/http';
import { RouterModule } from '@angular/router';

import { NgbModule } from '@ng-bootstrap/ng-bootstrap';

import { AppComponent } from './app.component';
import { OcrDemoComponent } from './ocr-demo/ocr-demo';

import { ErrorMessageDialogContent, ErrorMessageDialog } from './dialogs/error-message-dialog';
import { BlockUiDialog, BlockUiDialogContent } from './dialogs/block-ui-dialog';
import { OcrDemoProgressDialog, OcrDemoProgressDialogContent } from './dialogs/ocr-demo-progress-dialog';
import { OcrResultDownloadDialog, OcrResultDownloadDialogContent } from './dialogs/ocr-demo-result-download-dialog';

@NgModule({
  declarations: [
    AppComponent,
    OcrDemoComponent,
    ErrorMessageDialogContent,
    ErrorMessageDialog,
    BlockUiDialog,
    BlockUiDialogContent,
    OcrDemoProgressDialog,
    OcrDemoProgressDialogContent,
    OcrResultDownloadDialog,
    OcrResultDownloadDialogContent
  ],
  imports: [
    BrowserModule.withServerTransition({ appId: 'ng-cli-universal' }),
    HttpClientModule,
    FormsModule,
    RouterModule.forRoot([
      { path: '', component: OcrDemoComponent, pathMatch: 'full' },
    ])
  ],
  providers: [],
  bootstrap: [AppComponent]
})
export class AppModule { }
